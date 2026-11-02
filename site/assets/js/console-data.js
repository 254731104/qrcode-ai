/* ==========================================================================
   console-data.js — content catalogues for the landing console.

   The three tabs are genuinely different tools, not one form with a label
   swap:

     QR Codes      60+ payload types, style/design controls, scannability meter
     Smart Links   19 destination types, short code, link preview, UTM,
                   expiration, password, A/B destinations
     Barcodes      10 symbologies, value/GTIN/ISBN/add-on fields, appearance

   Labels and placeholders mirror the en-US locale dictionary
   (en-US locale chunk) rather than being invented.
   ========================================================================== */
(function (global) {
  "use strict";

  /* ------------------------------------------------ QR payload types ---- */
  // Types are grouped into categories; the strip shows a subset and
  // a "View More" affordance for the rest.
  var QR_TYPES = [
    { id: "url-website-link", label: "WEBSITE URL", group: "Basics", icon: "link", tint: "#7c3aed" },
    { id: "pdf-document", label: "PDF DOCUMENT", group: "Basics", icon: "file", tint: "#ef4444" },
    { id: "app-store-play-store", label: "APP STORE", group: "Basics", icon: "apple", tint: "#005eff" },
    { id: "form", label: "FORM", group: "Basics", icon: "form", tint: "#10a36c" },
    { id: "youtube", label: "YOUTUBE", group: "Basics", icon: "youtube", tint: "#ef4444" },
    { id: "email", label: "EMAIL", group: "Basics", icon: "mail", tint: "#0891b2" },
    { id: "phone-call", label: "PHONE CALL", group: "Basics", icon: "phone", tint: "#10a36c" },
    { id: "message-sms", label: "MESSAGE SMS", group: "Basics", icon: "sms", tint: "#7c3aed" },
    { id: "plain-text", label: "PLAIN TEXT", group: "Basics", icon: "text", tint: "#64748b" },
    { id: "wifi", label: "WIFI", group: "Basics", icon: "wifi", tint: "#005eff" },
    { id: "instagram", label: "INSTAGRAM", group: "Social Media", icon: "instagram", tint: "#ec4899" },
    { id: "facebook", label: "FACEBOOK", group: "Social Media", icon: "facebook", tint: "#005eff" },
    { id: "twitter-x", label: "TWITTER (X)", group: "Social Media", icon: "twitter", tint: "#0f172a" },
    { id: "linkedin", label: "LINKEDIN", group: "Social Media", icon: "linkedin", tint: "#0891b2" },
    { id: "tiktok", label: "TIKTOK", group: "Social Media", icon: "tiktok", tint: "#0f172a" },
    { id: "whatsapp", label: "WHATSAPP", group: "Communication", icon: "whatsapp", tint: "#10a36c" },
    { id: "telegram", label: "TELEGRAM", group: "Communication", icon: "telegram", tint: "#0891b2" },
    { id: "discord", label: "DISCORD", group: "Communication", icon: "discord", tint: "#5865f2" },
    { id: "event", label: "EVENT", group: "Business", icon: "calendar", tint: "#ef6008" },
    { id: "location", label: "LOCATION", group: "Business", icon: "pin", tint: "#10a36c" },
    { id: "product", label: "PRODUCT", group: "Business", icon: "tag", tint: "#f59e0b" },
    { id: "customer", label: "CUSTOMER", group: "Business", icon: "user", tint: "#7c3aed" },
    { id: "menu", label: "MENU", group: "Business", icon: "menu", tint: "#ef6008" },
    { id: "coupon", label: "COUPON", group: "Business", icon: "coupon", tint: "#ec4899" },
    { id: "gallery", label: "GALLERY", group: "Business", icon: "gallery", tint: "#0891b2" },
    { id: "feedback", label: "FEEDBACK", group: "Business", icon: "star", tint: "#f59e0b" },
    { id: "app-download", label: "APP DOWNLOAD", group: "Business", icon: "download", tint: "#005eff" },
    { id: "spotify", label: "SPOTIFY", group: "Music & Video", icon: "music", tint: "#10a36c" },
    { id: "mp3", label: "MP3", group: "Music & Video", icon: "music", tint: "#7c3aed" },
    { id: "video", label: "VIDEO", group: "Music & Video", icon: "play", tint: "#ef4444" },
    { id: "google-maps", label: "GOOGLE MAPS", group: "Navigation", icon: "map", tint: "#10a36c" },
    { id: "google-reviews", label: "GOOGLE REVIEWS", group: "Business", icon: "star", tint: "#f59e0b" },
    { id: "deep-link", label: "DEEP LINK", group: "Basics", icon: "smartphone", tint: "#5865f2" },
    { id: "crypto", label: "CRYPTO", group: "Finance", icon: "coin", tint: "#f59e0b" },
    { id: "text-message", label: "MESSAGE", group: "Communication", icon: "sms", tint: "#7c3aed" },

    /* --- 23 additional payload types so the landing console matches the
           editor catalogue (58 types, barcodes live in their own tab) --- */
    { id: "vcard", label: "VCARD", group: "Business", icon: "user", tint: "#7c3aed" },
    { id: "mecard", label: "MECARD", group: "Business", icon: "user", tint: "#0891b2" },
    { id: "snapchat", label: "SNAPCHAT", group: "Social Media", icon: "snapchat", tint: "#f59e0b" },
    { id: "pinterest", label: "PINTEREST", group: "Social Media", icon: "pinterest", tint: "#ef4444" },
    { id: "bio-link", label: "BIO LINK", group: "Social Media", icon: "link", tint: "#ec4899" },
    { id: "twitch", label: "TWITCH", group: "Music & Video", icon: "twitch", tint: "#5865f2" },
    { id: "soundcloud", label: "SOUNDCLOUD", group: "Music & Video", icon: "music", tint: "#ef6008" },
    { id: "line", label: "LINE", group: "Communication", icon: "line", tint: "#10a36c" },
    { id: "wechat", label: "WECHAT", group: "Communication", icon: "wechat", tint: "#10a36c" },
    { id: "paypal", label: "PAYPAL", group: "Finance", icon: "wallet", tint: "#0891b2" },
    { id: "ethereum", label: "ETHEREUM", group: "Finance", icon: "coin", tint: "#7c3aed" },
    { id: "pix", label: "PIX", group: "Finance", icon: "coin", tint: "#10a36c" },
    { id: "booking", label: "BOOKING", group: "Business", icon: "calendar", tint: "#005eff" },
    { id: "calendly", label: "CALENDLY", group: "Business", icon: "calendar", tint: "#5865f2" },
    { id: "amazon", label: "AMAZON", group: "Business", icon: "cart", tint: "#f59e0b" },
    { id: "etsy", label: "ETSY", group: "Business", icon: "cart", tint: "#ef6008" },
    { id: "tiktok-shop", label: "TIKTOK SHOP", group: "Business", icon: "bag", tint: "#0f172a" },
    { id: "github", label: "GITHUB", group: "Business", icon: "github", tint: "#0f172a" },
    { id: "google-drive", label: "GOOGLE DRIVE", group: "Navigation", icon: "drive", tint: "#f59e0b" },
    { id: "google-docs", label: "GOOGLE DOCS", group: "Navigation", icon: "file", tint: "#005eff" },
    { id: "google-slides", label: "GOOGLE SLIDES", group: "Navigation", icon: "play", tint: "#f59e0b" },
    { id: "contextual-routing", label: "CONTEXTUAL ROUTING", group: "Navigation", icon: "smartphone", tint: "#7c3aed" },
    { id: "multi-text", label: "MULTI TEXT", group: "Basics", icon: "text", tint: "#64748b" }
  ];

  var QR_TYPE_GROUPS = (function () {
    var seen = [], out = [];
    QR_TYPES.forEach(function (t) {
      if (seen.indexOf(t.group) < 0) { seen.push(t.group); out.push(t.group); }
    });
    return out;
  })();

  /* ------------------------------------------- Smart Link destinations ---- */
  // Slug order follows the link catalogue.
  var LINK_TYPES = [
    { id: "url-website-link", label: "WEBSITE URL", short: "website", icon: "link", tint: "#7c3aed" },
    { id: "pdf-document", label: "PDF DOCUMENT", short: "pdf", icon: "file", tint: "#ef4444" },
    { id: "app-store-play-store", label: "APP STORE", short: "app", icon: "apple", tint: "#005eff" },
    { id: "form", label: "FORM", short: "form", icon: "form", tint: "#10a36c" },
    { id: "youtube", label: "YOUTUBE", short: "youtube", icon: "youtube", tint: "#ef4444" },
    { id: "whatsapp", label: "WHATSAPP", short: "whatsapp", icon: "whatsapp", tint: "#10a36c" },
    { id: "telegram", label: "TELEGRAM", short: "telegram", icon: "telegram", tint: "#0891b2" },
    { id: "spotify", label: "SPOTIFY", short: "spotify", icon: "music", tint: "#10a36c" },
    { id: "twitch", label: "TWITCH", short: "twitch", icon: "twitch", tint: "#7c3aed" },
    { id: "github", label: "GITHUB", short: "github", icon: "github", tint: "#0f172a" },
    { id: "twitter-x", label: "TWITTER (X)", short: "twitter", icon: "twitter", tint: "#0f172a" },
    { id: "discord", label: "DISCORD", short: "discord", icon: "discord", tint: "#5865f2" },
    { id: "google-reviews", label: "GOOGLE REVIEWS", short: "reviews", icon: "star", tint: "#f59e0b" },
    { id: "google-maps", label: "GOOGLE MAPS", short: "maps", icon: "map", tint: "#10a36c" },
    { id: "gallery", label: "GALLERY", short: "gallery", icon: "gallery", tint: "#0891b2" },
    { id: "coupon", label: "COUPON", short: "coupon", icon: "coupon", tint: "#ec4899" },
    { id: "feedback", label: "FEEDBACK", short: "feedback", icon: "star", tint: "#f59e0b" },
    { id: "menu", label: "MENU", short: "menu", icon: "menu", tint: "#ef6008" },
    { id: "message", label: "MESSAGE", short: "message", icon: "sms", tint: "#7c3aed" },
    { id: "mp3", label: "MP3", short: "mp3", icon: "music", tint: "#7c3aed" }
  ];

  // The five destination kinds that need extra fields.
  var LINK_SUBTITLES = {
    gallery: "Curate the image gallery that opens from this Smart Link.",
    coupon: "Design the coupon page that opens from this Smart Link.",
    feedback: "Configure the rating page that opens from this Smart Link.",
    menu: "Build the menu page that opens from this Smart Link.",
    message: "Write the message page that opens from this Smart Link.",
    mp3: "Upload the audio track that plays from this Smart Link.",
    form: "Build the form that opens from this Smart Link and collect responses in your workspace."
  };

  var LINK_PLACEHOLDERS = {
    "url-website-link": "https://website.com",
    "pdf-document": "https://example.com/document.pdf",
    "app-store-play-store": "https://apps.apple.com/app/id…",
    "form": "https://example.com/form",
    "youtube": "https://youtube.com/watch?v=…",
    "whatsapp": "https://wa.me/15550001234",
    "telegram": "https://t.me/example",
    "spotify": "https://open.spotify.com/track/…",
    "twitch": "https://twitch.tv/example",
    "github": "https://github.com/example",
    "twitter-x": "https://x.com/example",
    "discord": "https://discord.gg/example",
    "google-reviews": "https://g.page/example",
    "google-maps": "https://maps.app.goo.gl/example",
    "gallery": "https://example.com/gallery",
    "coupon": "https://example.com/coupon",
    "feedback": "https://example.com/feedback",
    "menu": "https://example.com/menu",
    "message": "https://example.com/message",
    "mp3": "https://example.com/track.mp3"
  };

  // Tools offered as chips on the Smart Link panel.
  var LINK_TOOLS = [
    { id: "utm", label: "UTM", icon: "tag" },
    { id: "expiration", label: "Expiration", icon: "clock" },
    { id: "password", label: "Password", icon: "lock" },
    { id: "ab", label: "A/B test", icon: "split" },
    { id: "routing", label: "Destinations", icon: "route" }
  ];

  // Social preview targets offered under the link preview.
  var SOCIAL_TARGETS = [
    { id: "twitter", label: "Twitter" },
    { id: "facebook", label: "Facebook" },
    { id: "linkedin", label: "LinkedIn" },
    { id: "whatsapp", label: "WhatsApp" },
    { id: "telegram", label: "Telegram" },
    { id: "wechat", label: "WeChat" }
  ];

  /* ------------------------------------------------------- barcodes ----- */
  // Placeholders and validation messages copied from the barcode editor i18n.
  var BARCODE_TYPES = [
    {
      id: "code128", label: "Code 128", tint: "#005eff",
      placeholder: "ABC-123456",
      field: "value",
      hint: "Code 128 supports up to 80 characters",
      maxLength: 80,
      charset: /^[\\x20-\\x7E]+$/
    },
    {
      id: "ean13", label: "EAN-13", tint: "#10a36c",
      placeholder: "13 digits, for example 4006381333931",
      field: "value",
      hint: "13 digits, for example 4006381333931",
      digits: 13
    },
    {
      id: "ean8", label: "EAN-8", tint: "#0891b2",
      placeholder: "8 digits, for example 96385074",
      field: "value",
      digits: 8
    },
    {
      id: "upca", label: "UPC-A", tint: "#7c3aed",
      placeholder: "12 digits, for example 036000291452",
      field: "value",
      digits: 12
    },
    {
      id: "upce", label: "UPC-E", tint: "#ec4899",
      placeholder: "8-digit compressed UPC-E, for example 01234565",
      field: "value",
      digits: 8,
      error: "Enter the 8-digit UPC-E form starting with 0 or 1 and a valid check digit"
    },
    {
      id: "code39", label: "Code 39", tint: "#ef6008",
      placeholder: "ABC-123",
      field: "value",
      hint: "Use A–Z, 0–9, spaces, and - . $ / + % only",
      maxLength: 60,
      charset: /^[0-9A-Z. $/+%-]+$/
    },
    {
      id: "itf14", label: "ITF-14", tint: "#5865f2",
      placeholder: "14 digits, for example 15400141288763",
      field: "value",
      digits: 14
    },
    {
      id: "isbn", label: "ISBN", tint: "#f59e0b",
      placeholder: "978-0-306-40615-7 or 0-306-40615-2",
      field: "isbn",
      error: "Enter a valid ISBN-10 or ISBN-13"
    },
    {
      id: "gs1-128", label: "GS1-128", tint: "#0891b2",
      placeholder: "(01) 09521234543213 (10) ABC123",
      field: "ai",
      hint: "Add at least one GS1 Application Identifier",
      error: "Add at least one GS1 Application Identifier"
    },
    {
      id: "datamatrix", label: "Data Matrix", tint: "#0f172a",
      placeholder: "Enter printable ASCII text...",
      field: "value",
      hint: "This format accepts printable ASCII characters only",
      maxLength: 500,
      charset: /^[\\x20-\\x7E]+$/
    }
  ];

  // Optional EAN / ISBN add-on digits.
  var BARCODE_ADDONS = [
    { id: "isbn-addon", label: "ISBN price add-on (optional)", digits: 5, error: "The ISBN price add-on must contain exactly 5 digits" },
    { id: "addon", label: "EAN add-on (optional)", digits: [2, 5], error: "The EAN add-on must contain exactly 2 or 5 digits" }
  ];

  var BARCODE_ENVIRONMENTS = [
    { id: "product", label: "Product packaging" },
    { id: "shipping", label: "Shipping label" },
    { id: "print", label: "Book and print" },
    { id: "retail", label: "Retail display" },
    { id: "ticket", label: "Ticket and admission" },
    { id: "inventory", label: "Inventory tag" }
  ];

  /* ------------------------------------------------------- QR styles ---- */
  var QR_STYLES = [
    { id: "custom", label: "Custom QR", subtitle: "Design your own", icon: "qr" },
    { id: "image", label: "Image QR", subtitle: "With background image", icon: "image" },
    { id: "art", label: "QR Art", subtitle: "AI generated design", icon: "sparkles" }
  ];

  global.ConsoleData = {
    QR_TYPES: QR_TYPES,
    QR_TYPE_GROUPS: QR_TYPE_GROUPS,
    LINK_TYPES: LINK_TYPES,
    LINK_SUBTITLES: LINK_SUBTITLES,
    LINK_PLACEHOLDERS: LINK_PLACEHOLDERS,
    LINK_TOOLS: LINK_TOOLS,
    SOCIAL_TARGETS: SOCIAL_TARGETS,
    BARCODE_TYPES: BARCODE_TYPES,
    BARCODE_ADDONS: BARCODE_ADDONS,
    BARCODE_ENVIRONMENTS: BARCODE_ENVIRONMENTS,
    QR_STYLES: QR_STYLES
  };
})(window);
