/* queue.js - 串行批量处理队列（可取消、状态回调、汇总） */
(function (root) {
  'use strict';

  function Queue(options) {
    options = options || {};
    this.items = [];
    this.onUpdate = options.onUpdate || function () {};
    this.onDone = options.onDone || function () {};
    this.processor = options.processor || function () { return Promise.resolve(null); };
    this.cancelled = false;
    this.running = false;
  }

  Queue.prototype.add = function (files) {
    var list = Array.prototype.slice.call(files || []).slice(0, 10);
    for (var i = 0; i < list.length; i++) {
      this.items.push({
        id: 'q' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 7),
        file: list[i],
        name: list[i].name || ('image-' + (i + 1)),
        status: 'Queued',
        result: null,
        error: null
      });
    }
    this.onUpdate(this.items);
    return this.items.length;
  };

  Queue.prototype.remove = function (id) {
    if (this.running && this.items.length && this.items[0].id === id) return false;
    this.items = this.items.filter(function (it) { return it.id !== id; });
    this.onUpdate(this.items);
    return true;
  };

  Queue.prototype.cancel = function () {
    this.cancelled = true;
    for (var i = 0; i < this.items.length; i++) {
      if (this.items[i].status === 'Queued') this.items[i].status = 'Cancelled';
    }
    this.onUpdate(this.items);
  };

  Queue.prototype.clear = function () {
    this.items = [];
    this.cancelled = false;
    this.onUpdate(this.items);
  };

  Queue.prototype.start = function () {
    var self = this;
    if (this.running) return Promise.resolve(null);
    this.running = true;
    this.cancelled = false;
    var processed = 0, failed = 0;
    var order = this.items.slice();

    function next(i) {
      if (i >= order.length || self.cancelled) {
        self.running = false;
        var summary = { processed: processed, failed: failed, cancelled: self.cancelled };
        self.onDone(summary);
        return Promise.resolve(summary);
      }
      var item = order[i];
      if (item.status === 'Cancelled' || item.status === 'Done') return next(i + 1);
      item.status = 'Processing';
      self.onUpdate(self.items);
      return Promise.resolve()
        .then(function () { return self.processor(item.file, item); })
        .then(function (result) {
          item.result = result;
          item.status = 'Done';
          processed++;
        })
        .catch(function (err) {
          item.status = 'Failed';
          item.error = (err && err.message) || 'Processing failed';
          failed++;
        })
        .then(function () {
          self.onUpdate(self.items);
          // 让出主线程，避免长时间阻塞 UI
          return new Promise(function (r) { setTimeout(r, 0); });
        })
        .then(function () { return next(i + 1); });
    }
    return next(0);
  };

  root.RemoveBgQueue = Queue;
})(typeof window !== 'undefined' ? window : globalThis);
