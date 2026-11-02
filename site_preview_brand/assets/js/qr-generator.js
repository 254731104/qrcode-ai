/* ==========================================================================
   qr-generator.js — the editor: 60+ content types, live preview, styling
   controls, validation, downloads (PNG / SVG / JPEG / PDF-print) and local
   scan-analytics simulation.
   ========================================================================== */
(function () {
  "use strict";

  if (!window.QRCodeCore) {
    console.error("qr-core.js failed to load");
    return;
  }

  /* ------------------------------------------------------------ content types */
  var TYPES = [
    { id: "url", group: "Essentials", label: "URL / Link", icon: "🔗", color: "#2563eb", needs: ["url"], desc: "Any website, short link or deep link" },
    { id: "text", group: "Essentials", label: "Plain Text", icon: "📝", color: "#0f9d58", needs: ["text"], desc: "Any message, note or snippet" },
    { id: "email", group: "Essentials", label: "Email", icon: "✉️", color: "#ea4335", needs: ["email", "emailSubject"], desc: "Address with optional subject & body" },
    { id: "sms", group: "Essentials", label: "SMS", icon: "💬", color: "#25d366", needs: ["phone", "smsBody"], desc: "Pre-filled text message" },
    { id: "phone", group: "Essentials", label: "Phone Call", icon: "📞", color: "#0ca678", needs: ["phone"], desc: "Tap-to-call number" },
    { id: "tel", group: "Essentials", label: "Telephone", icon: "☎️", color: "#1098ad", desc: "Dial a phone number" },
    { id: "geo", group: "Essentials", label: "Location", icon: "📍", color: "#e8590c", needs: ["lat", "lng"], desc: "Latitude / longitude coordinates" },
    { id: "mecard", group: "Essentials", label: "MeCard", icon: "🪪", color: "#7048e8", needs: ["mcName", "mcPhone"], desc: "Compact contact card format" },

    { id: "wifi", group: "Connectivity", label: "WiFi", icon: "📶", color: "#1864ab", needs: ["wifiSsid", "wifiPass", "wifiEnc"], desc: "Network name, password and encryption" },
    { id: "vcard", group: "Connectivity", label: "vCard Contact", icon: "📇", color: "#5f3dc4", needs: ["vcFirst", "vcLast"], desc: "Business card / visiting card" },
    { id: "mecard2", group: "Connectivity", label: "Contact Card", icon: "🧑‍💼", color: "#6741d9", needs: ["mcName", "mcPhone"], desc: "Digital contact card" },
    { id: "link", group: "Connectivity", label: "Social Link", icon: "🔗", color: "#1c7ed6", needs: ["url"], desc: "Profile or landing page link" },

    { id: "whatsapp", group: "Social", label: "WhatsApp", icon: "💬", color: "#25d366", needs: ["phone"], desc: "Open a chat with a number" },
    { id: "instagram", group: "Social", label: "Instagram", icon: "📷", color: "#e1306c", needs: ["instagramUser"], desc: "Profile, post or reel" },
    { id: "facebook", group: "Social", label: "Facebook", icon: "👍", color: "#1877f2", needs: ["facebookUrl"], desc: "Page, group or profile" },
    { id: "tiktok", group: "Social", label: "TikTok", icon: "🎵", color: "#010101", needs: ["tiktokUser"], desc: "TikTok profile or video" },
    { id: "youtube", group: "Social", label: "YouTube", icon: "▶️", color: "#ff0033", needs: ["youtubeUrl"], desc: "Video or channel URL" },
    { id: "twitter", group: "Social", label: "X (Twitter)", icon: "𝕏", color: "#000000", needs: ["twitterUser"], desc: "Profile or specific tweet" },
    { id: "linkedin", group: "Social", label: "LinkedIn", icon: "💼", color: "#0a66c2", needs: ["linkedinUrl"], desc: "Profile or company page" },
    { id: "tiktokshop", group: "Social", label: "TikTok Shop", icon: "🛍️", color: "#fe2c55", needs: ["tiktokShopUrl"], desc: "Affiliate shop link" },
    { id: "snapchat", group: "Social", label: "Snapchat", icon: "👻", color: "#fffc00", needs: ["snapchatUser"], desc: "Profile, Story or Spotlight" },
    { id: "discord", group: "Social", label: "Discord", icon: "🎮", color: "#5865f2", needs: ["discordServer"], desc: "Server invite" },
    { id: "telegram", group: "Social", label: "Telegram", icon: "✈️", color: "#26a5e4", needs: ["telegramUser"], desc: "Channel or chat" },
    { id: "twitch", group: "Social", label: "Twitch", icon: "🟣", color: "#9146ff", needs: ["twitchChannel"], desc: "Channel or clip" },
    { id: "soundcloud", group: "Social", label: "SoundCloud", icon: "🔊", color: "#ff5500", needs: ["soundcloudUrl"], desc: "Track or playlist" },
    { id: "spotify", group: "Social", label: "Spotify", icon: "🟢", color: "#1db954", needs: ["spotifyUrl"], desc: "Track, album, playlist or podcast" },
    { id: "line", group: "Social", label: "LINE", icon: "🟩", color: "#06c755", needs: ["lineId"], desc: "LINE ID or share link" },

    { id: "paypal", group: "Payment", label: "PayPal", icon: "🅿️", color: "#003087", needs: ["paypalLink"], desc: "Tip jar, invoice or checkout" },
    { id: "bitcoin", group: "Payment", label: "Bitcoin", icon: "₿", color: "#f7931a", needs: ["btcAddress"], desc: "Wallet address with optional amount" },
    { id: "ethereum", group: "Payment", label: "Ethereum", icon: "Ξ", color: "#627eea", needs: ["ethAddress"], desc: "ETH wallet address" },
    { id: "pix", group: "Payment", label: "PIX (Brazil)", icon: "🟩", color: "#00a5a5", needs: ["pixKey", "pixName"], desc: "Brazilian instant payment key" },

    { id: "event", group: "Business", label: "Event", icon: "📅", color: "#f03e3e", needs: ["eventTitle", "eventStart"], desc: "Calendar event with location" },
    { id: "menu", group: "Business", label: "Menu", icon: "🍽️", color: "#e8590c", needs: ["menuUrl"], desc: "Digital menu with daily specials" },
    { id: "pdf", group: "Business", label: "PDF Document", icon: "📄", color: "#c92a2a", needs: ["pdfUrl"], desc: "Link to a PDF file" },
    { id: "gallery", group: "Business", label: "Image Gallery", icon: "🖼️", color: "#1971c2", needs: ["galleryUrl"], desc: "Photo or album collection" },
    { id: "form", group: "Business", label: "Google Form", icon: "📋", color: "#4285f4", needs: ["formUrl"], desc: "Survey or feedback form" },
    { id: "booking", group: "Business", label: "Booking Page", icon: "📆", color: "#7048e8", needs: ["bookingUrl"], desc: "Reservation or appointment link" },
    { id: "calendly", group: "Business", label: "Calendly", icon: "📅", color: "#006bff", needs: ["calendlyUrl"], desc: "Scheduling page" },
    { id: "amazon", group: "Business", label: "Amazon Product", icon: "📦", color: "#ff9900", needs: ["productUrl"], desc: "Storefront or product listing" },
    { id: "etsy", group: "Business", label: "Etsy Shop", icon: "🎨", color: "#f1641e", needs: ["etsyUrl"], desc: "Shop or listing" },
    { id: "appstore", group: "Business", label: "App Store / Play", icon: "📲", color: "#0a66c2", needs: ["appUrl"], desc: "Mobile app download link" },
    { id: "googlemaps", group: "Business", label: "Google Maps", icon: "🗺️", color: "#34a853", needs: ["mapsQuery"], desc: "Place, address or coordinates" },
    { id: "googledrive", group: "Business", label: "Google Drive", icon: "📁", color: "#0f9d58", needs: ["driveUrl"], desc: "Shared file or folder" },
    { id: "googledocs", group: "Business", label: "Google Docs", icon: "📄", color: "#4285f4", needs: ["docsUrl"], desc: "Document, sheet or slide" },
    { id: "googleslides", group: "Business", label: "Google Slides", icon: "📊", color: "#ff9f0a", needs: ["slidesUrl"], desc: "Presentation deck" },
    { id: "googleReviews", group: "Business", label: "Google Reviews", icon: "⭐", color: "#fbbc04", needs: ["reviewPlaceId"], desc: "Send visitors to your review page" },
    { id: "github", group: "Business", label: "GitHub", icon: "🐙", color: "#24292f", needs: ["githubUrl"], desc: "Repository or profile" },

    { id: "appdownload", group: "Advanced", label: "App Download Link", icon: "📲", color: "#0a66c2", needs: ["appUrl", "appPlatform"], desc: "Smart link that detects the device" },
    { id: "deeplink", group: "Advanced", label: "Deep Link", icon: "🔗", color: "#7048e8", needs: ["deepWeb", "deepApp"], desc: "Route native app users to the app" },
    { id: "contextual", group: "Advanced", label: "Contextual Routing", icon: "🎯", color: "#f76707", needs: ["ctxUrl", "ctxAndroid", "ctxIos"], desc: "Different destinations per platform" },
    { id: "shortener", group: "Advanced", label: "URL Shortener", icon: "🔗", color: "#1864ab", needs: ["url"], desc: "Local short link with editable target" },
    { id: "utm", group: "Advanced", label: "UTM Builder", icon: "🏷️", color: "#0ca678", needs: ["url", "utmSource"], desc: "Tag links with campaign parameters" },
    { id: "barcode128", group: "Advanced", label: "Barcode Code 128", icon: "📊", color: "#364fc7", needs: ["text"], desc: "Code 128 linear barcode" },
    { id: "barcode39", group: "Advanced", label: "Barcode Code 39", icon: "📊", color: "#087f5b", needs: ["text"], desc: "Code 39 linear barcode" },
    { id: "ean13", group: "Advanced", label: "Barcode EAN-13", icon: "🔢", color: "#5f3dc4", needs: ["text"], desc: "Retail EAN-13 (12 digits + check)" },
    { id: "upca", group: "Advanced", label: "Barcode UPC-A", icon: "🔢", color: "#c2255c", needs: ["text"], desc: "UPC-A 12-digit product code" },
    { id: "datamatrix", group: "Advanced", label: "Data Matrix", icon: "▦", color: "#364fc7", needs: ["text"], desc: "2D stacked barcode (GS1)" },
    { id: "textmulti", group: "Advanced", label: "Multi-line Text", icon: "🗒️", color: "#d6336c", needs: ["text"], desc: "Long text payload for stickers" },
    { id: "rickroll", group: "Fun", label: "Easter Egg", icon: "🕺", color: "#e64980", needs: [], desc: "The classic rickroll QR payload" }
  ];

  var TYPE_MAP = {};
  TYPES.forEach(function (t) { TYPE_MAP[t.id] = t; });

  /* --------------------------------------------------------- field templates */
  var FIELDS = {
    url: { label: "Website URL", type: "url", placeholder: "https://example.com", required: true },
    text: { label: "Text content", type: "textarea", placeholder: "Type any message…", required: true },
    textmulti: { label: "Text content", type: "textarea", placeholder: "Multiple lines of text…", required: true },
    email: { label: "Email address", type: "email", placeholder: "name@example.com", required: true },
    emailSubject: { label: "Subject (optional)", type: "text", placeholder: "Hello there" },
    emailBody: { label: "Message (optional)", type: "textarea", placeholder: "Pre-filled body text" },
    phone: { label: "Phone number", type: "tel", placeholder: "+1 555 000 1234", required: true },
    smsBody: { label: "Message (optional)", type: "textarea", placeholder: "Hi, I would like more info…" },
    lat: { label: "Latitude", type: "text", placeholder: "48.858370", required: true },
    lng: { label: "Longitude", type: "text", placeholder: "2.294481", required: true },
    mcName: { label: "Full name", type: "text", placeholder: "Jane Doe", required: true },
    mcPhone: { label: "Phone", type: "tel", placeholder: "+1 555 000 1234", required: true },
    mcEmail: { label: "Email", type: "email", placeholder: "jane@example.com" },
    mcOrg: { label: "Organization", type: "text", placeholder: "Acme Inc." },
    wifiSsid: { label: "Network name (SSID)", type: "text", placeholder: "MyHomeWiFi", required: true },
    wifiPass: { label: "Password", type: "text", placeholder: "Network password", required: true },
    wifiEnc: { label: "Encryption", type: "select", required: true, options: [["WPA", "WPA / WPA2 / WPA3"], ["WEP", "WEP"], ["nopass", "No password"]] },
    vcFirst: { label: "First name", type: "text", placeholder: "Jane", required: true },
    vcLast: { label: "Last name", type: "text", placeholder: "Doe", required: true },
    vcOrg: { label: "Company", type: "text", placeholder: "Acme Inc." },
    vcTitle: { label: "Job title", type: "text", placeholder: "Product Designer" },
    vcPhone: { label: "Phone", type: "tel", placeholder: "+1 555 000 1234" },
    vcEmail: { label: "Email", type: "email", placeholder: "jane@acme.com" },
    vcSite: { label: "Website", type: "url", placeholder: "https://acme.com" },
    vcAddress: { label: "Address", type: "text", placeholder: "1 Market St, San Francisco" },
    vcCity: { label: "City", type: "text", placeholder: "San Francisco" },
    vcZip: { label: "Postal code", type: "text", placeholder: "94105" },
    vcCountry: { label: "Country", type: "text", placeholder: "USA" },
    instagramUser: { label: "Instagram username or URL", type: "text", placeholder: "@yourbrand or https://instagram.com/yourbrand", required: true },
    facebookUrl: { label: "Facebook page URL", type: "url", placeholder: "https://facebook.com/yourpage", required: true },
    tiktokUser: { label: "TikTok username", type: "text", placeholder: "@yourbrand", required: true },
    tiktokShopUrl: { label: "TikTok Shop URL", type: "url", placeholder: "https://shop.tiktok.com/…", required: true },
    youtubeUrl: { label: "YouTube URL", type: "url", placeholder: "https://youtube.com/watch?v=…", required: true },
    twitterUser: { label: "X / Twitter handle", type: "text", placeholder: "@yourbrand", required: true },
    linkedinUrl: { label: "LinkedIn URL", type: "url", placeholder: "https://linkedin.com/in/you", required: true },
    snapchatUser: { label: "Snapchat username", type: "text", placeholder: "yourbrand", required: true },
    discordServer: { label: "Discord invite URL", type: "url", placeholder: "https://discord.gg/xxxx", required: true },
    telegramUser: { label: "Telegram handle or URL", type: "text", placeholder: "@yourchannel", required: true },
    twitchChannel: { label: "Twitch channel", type: "text", placeholder: "yourchannel", required: true },
    soundcloudUrl: { label: "SoundCloud URL", type: "url", placeholder: "https://soundcloud.com/artist/track", required: true },
    spotifyUrl: { label: "Spotify URL", type: "url", placeholder: "https://open.spotify.com/track/…", required: true },
    lineId: { label: "LINE ID", type: "text", placeholder: "@yourbrand", required: true },
    paypalLink: { label: "PayPal.me or checkout URL", type: "url", placeholder: "https://paypal.me/yourbrand", required: true },
    btcAddress: { label: "Bitcoin wallet address", type: "text", placeholder: "bc1q…", required: true },
    btcAmount: { label: "Amount in BTC (optional)", type: "text", placeholder: "0.001" },
    ethAddress: { label: "Ethereum address", type: "text", placeholder: "0x…", required: true },
    pixKey: { label: "PIX key (CPF, email, phone…)", type: "text", placeholder: "name@example.com", required: true },
    pixName: { label: "Account holder name", type: "text", placeholder: "Jane Doe", required: true },
    eventTitle: { label: "Event title", type: "text", placeholder: "Launch party", required: true },
    eventStart: { label: "Start date & time", type: "datetime-local", required: true },
    eventEnd: { label: "End date & time", type: "datetime-local" },
    eventLoc: { label: "Location", type: "text", placeholder: "18 Rue de Rivoli, Paris" },
    menuUrl: { label: "Menu URL", type: "url", placeholder: "https://yourmenu.com", required: true },
    pdfUrl: { label: "Public PDF URL", type: "url", placeholder: "https://example.com/brochure.pdf", required: true },
    galleryUrl: { label: "Gallery URL", type: "url", placeholder: "https://photos.example.com", required: true },
    formUrl: { label: "Google Form URL", type: "url", placeholder: "https://docs.google.com/forms/…", required: true },
    bookingUrl: { label: "Booking page URL", type: "url", placeholder: "https://booking.example.com", required: true },
    calendlyUrl: { label: "Calendly URL", type: "url", placeholder: "https://calendly.com/you", required: true },
    productUrl: { label: "Amazon product URL", type: "url", placeholder: "https://amazon.com/dp/B0…", required: true },
    etsyUrl: { label: "Etsy shop URL", type: "url", placeholder: "https://etsy.com/shop/you", required: true },
    appUrl: { label: "App store URL", type: "url", placeholder: "https://apps.apple.com/app/id…", required: true },
    appPlatform: { label: "Store preference", type: "select", required: true, options: [["auto", "Detect automatically"], ["ios", "iOS App Store"], ["android", "Google Play"], ["web", "Web fallback"]] },
    mapsQuery: { label: "Place, address or coordinates", type: "text", placeholder: "Eiffel Tower, Paris", required: true },
    driveUrl: { label: "Google Drive share URL", type: "url", placeholder: "https://drive.google.com/file/d/…", required: true },
    docsUrl: { label: "Google Docs URL", type: "url", placeholder: "https://docs.google.com/document/d/…", required: true },
    slidesUrl: { label: "Google Slides URL", type: "url", placeholder: "https://docs.google.com/presentation/d/…", required: true },
    reviewPlaceId: { label: "Google Maps place ID or review URL", type: "text", placeholder: "https://g.page/… or ChIJ…", required: true },
    githubUrl: { label: "GitHub URL", type: "url", placeholder: "https://github.com/you", required: true },
    appWeb: { label: "Web fallback URL", type: "url", placeholder: "https://example.com/app", required: true },
    deepWeb: { label: "Deep link (app)", type: "text", placeholder: "myapp://open", required: true },
    deepApp: { label: "Web fallback URL", type: "url", placeholder: "https://example.com", required: true },
    ctxUrl: { label: "Default destination", type: "url", placeholder: "https://example.com", required: true },
    ctxAndroid: { label: "Android app URI", type: "text", placeholder: "myapp://android" },
    ctxIos: { label: "iOS app URI", type: "text", placeholder: "myapp://ios" },
    utmSource: { label: "Campaign source (utm_source)", type: "text", placeholder: "newsletter", required: true },
    utmMedium: { label: "Campaign medium (utm_medium)", type: "text", placeholder: "email" },
    utmCampaign: { label: "Campaign name (utm_campaign)", type: "text", placeholder: "spring_launch" },
    utmTerm: { label: "Campaign term (utm_term)", type: "text", placeholder: "running+shoes" },
    utmContent: { label: "Campaign content (utm_content)", type: "text", placeholder: "logolink_v2" }
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function val(key, fallback) {
    return Object.prototype.hasOwnProperty.call(state, key) && state[key] !== "" ? state[key] : (fallback || "");
  }

  /* --------------------------------------------------------- payload builder */
  function stripScheme(url) {
    return String(url || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  }

  function buildPayload() {
    var t = state.type;
    switch (t) {
      case "url":
      case "link":
      case "shortener":
        return val("url", siteHome());
      case "text":
      case "textmulti":
        return val("text", "Hello from " + ((window.SITE_CONFIG && window.SITE_CONFIG.brandName) || ""));
      case "email": {
        var e = "mailto:" + val("email");
        var s = val("emailSubject"), b = val("emailBody");
        var q = [];
        if (s) q.push("subject=" + encodeURIComponent(s));
        if (b) q.push("body=" + encodeURIComponent(b));
        return q.length ? e + "?" + q.join("&") : e;
      }
      case "sms":
        return "SMSTO:" + stripScheme(val("phone")) + ":" + val("smsBody");
      case "phone":
        return "tel:" + stripScheme(val("phone"));
      case "tel":
        return "tel:" + stripScheme(val("phone"));
      case "geo":
        return "geo:" + val("lat", "48.858370") + "," + val("lng", "2.294481");
      case "mecard":
      case "mecard2": {
        var m = "MECARD:N:" + val("mcName").replace(/[;,]/g, " ") + ";TEL:" + stripScheme(val("mcPhone")) + ";";
        if (val("mcEmail")) m += "EMAIL:" + val("mcEmail") + ";";
        if (val("mcOrg")) m += "ORG:" + val("mcOrg") + ";";
        return m + ";;";
      }
      case "wifi": {
        var enc = val("wifiEnc", "WPA");
        var ssid = val("wifiSsid");
        var pass = enc === "nopass" ? "" : val("wifiPass");
        return "WIFI:T:" + enc + ";S:" + ssid + (pass ? ";P:" + pass : "") + ";;";
      }
      case "vcard": {
        var lines = ["BEGIN:VCARD", "VERSION:3.0"];
        lines.push("N:" + val("vcLast") + ";" + val("vcFirst") + ";;;");
        lines.push("FN:" + (val("vcFirst") + " " + val("vcLast")).trim());
        if (val("vcOrg")) lines.push("ORG:" + val("vcOrg"));
        if (val("vcTitle")) lines.push("TITLE:" + val("vcTitle"));
        if (val("vcPhone")) lines.push("TEL;TYPE=CELL:" + stripScheme(val("vcPhone")));
        if (val("vcEmail")) lines.push("EMAIL:" + val("vcEmail"));
        if (val("vcSite")) lines.push("URL:" + val("vcSite"));
        var addr = [val("vcAddress"), val("vcCity"), val("vcZip"), val("vcCountry")].filter(Boolean).join(", ");
        if (addr) lines.push("ADR;TYPE=WORK:;;" + addr + ";;;;");
        lines.push("END:VCARD");
        return lines.join("\n");
      }
      case "whatsapp":
        return "https://wa.me/" + stripScheme(val("phone")).replace(/[^0-9]/g, "");
      case "instagram": {
        var ig = val("instagramUser");
        return /^https?:/i.test(ig) ? ig : "https://instagram.com/" + ig.replace(/^@/, "") + "/";
      }
      case "facebook":
      case "youtube":
      case "linkedin":
      case "snapchat":
      case "tiktokshop":
      case "calendly":
      case "etsy":
      case "pdf":
      case "driveUrl":
      case "docsUrl":
      case "slidesUrl":
      case "formUrl":
      case "menuUrl":
      case "galleryUrl":
      case "bookingUrl":
      case "soundcloudUrl":
      case "spotifyUrl":
      case "discordServer":
      case "githubUrl":
      case "paypalLink":
        // the form field key differs from the type id for several types
        return val((TYPE_MAP[t] && TYPE_MAP[t].needs && TYPE_MAP[t].needs[0]) || t);
      case "tiktok":
        return "https://tiktok.com/@" + val("tiktokUser").replace(/^@/, "");
      case "twitter":
        return "https://x.com/" + val("twitterUser").replace(/^@/, "");
      case "twitch":
        return "https://twitch.tv/" + val("twitchChannel").replace(/^@/, "");
      case "telegram":
        return /^https?:/i.test(val("telegramUser")) ? val("telegramUser") : "https://t.me/" + val("telegramUser").replace(/^@/, "");
      case "line":
        return "https://line.me/R/ti/p/" + encodeURIComponent(val("lineId"));
      case "bitcoin":
        return "bitcoin:" + val("btcAddress") + (val("btcAmount") ? "?amount=" + val("btcAmount") : "");
      case "ethereum":
        return "ethereum:" + val("ethAddress");
      case "pix": {
        var pixKey = val("pixKey");
        var isEmail = /@/.test(pixKey) ? true : /^\+?\d{10,13}$/.test(pixKey.replace(/[^+\d]/g, "")) && /\+/.test(pixKey);
        var isPhone = /^\+?\d{10,13}$/.test(pixKey.replace(/[\s()-]/g, ""));
        return "https://pix.example.com/pay?" + (isEmail ? "email" : isPhone ? "phone" : "cpf") + "=" + encodeURIComponent(pixKey) + "&name=" + encodeURIComponent(val("pixName"));
      }
      case "event": {
        var fmt = function (iso) {
          if (!iso) return "";
          return iso.replace(/[-:]/g, "").replace(/\.\d+$/, "") + "00";
        };
        var ev = ["BEGIN:VEVENT", "SUMMARY:" + val("eventTitle")];
        if (val("eventStart")) ev.push("DTSTART:" + fmt(val("eventStart")));
        if (val("eventEnd")) ev.push("DTEND:" + fmt(val("eventEnd")));
        if (val("eventLoc")) ev.push("LOCATION:" + val("eventLoc"));
        ev.push("END:VEVENT");
        return ev.join("\n");
      }
      case "productUrl":
      case "appUrl":
        return val((TYPE_MAP[t] && TYPE_MAP[t].needs && TYPE_MAP[t].needs[0]) || t);
      case "mapsQuery":
        return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(val("mapsQuery"));
      case "googleReviews": {
        var rp = val("reviewPlaceId");
        return /^https?:/i.test(rp) ? rp : "https://search.google.com/local/reviews?placeid=" + encodeURIComponent(rp);
      }
      case "appdownload": {
        var pref = val("appPlatform", "auto");
        var appUrl = val("appUrl");
        var web = val("appWeb", appUrl);
        var bridge = "https://qr.example.com/go?to=" + encodeURIComponent(appUrl) + "&web=" + encodeURIComponent(web) + "&os=" + pref;
        return bridge;
      }
      case "deeplink": {
        var w = val("deepWeb"), a = val("deepApp");
        return "https://qr.example.com/go?to=" + encodeURIComponent(a) + "&web=" + encodeURIComponent(w) + "&os=auto";
      }
      case "contextual": {
        return "https://qr.example.com/go?url=" + encodeURIComponent(val("ctxUrl")) +
          "&android=" + encodeURIComponent(val("ctxAndroid")) +
          "&ios=" + encodeURIComponent(val("ctxIos"));
      }
      case "utm": {
        var base = val("url");
        var parts = [];
        ["utmSource:utm_source", "utmMedium:utm_medium", "utmCampaign:utm_campaign", "utmTerm:utm_term", "utmContent:utm_content"].forEach(function (pair) {
          var bits = pair.split(":");
          var v = val(bits[0]);
          if (v) parts.push(bits[1] + "=" + encodeURIComponent(v));
        });
        return parts.length ? base + (base.indexOf("?") >= 0 ? "&" : "?") + parts.join("&") : base;
      }
      case "appstore":
        return val("appUrl");
      case "appWeb":
        return val("appWeb");
      case "rickroll":
        return "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
      default:
        return siteHome();
    }
  }

  /* The site's own address, used as the default payload. Falls back to a
     placeholder host when site.config.json has not been filled in yet, so
     the editor always produces a valid URL. */
  function siteHome() {
    var base = (window.SITE_CONFIG && window.SITE_CONFIG.siteUrl) || "";
    if (!base || base.indexOf("__") === 0) base = "https://example.com";
    return base.replace(/\/$/, "") + "/";
  }

  /* ------------------------------------------------------------------ state */
  var state = {
    type: "url",
    url: siteHome(),
    ecLevel: "M",
    fgColor: "#111111",
    bgColor: "#ffffff",
    dotShape: "rounded",
    eyeShape: "rounded",
    outerShape: "square",
    transparentBg: false,
    logoScale: 22,
    logoData: null,
    moduleSize: 8,
    margin: 4,
    size: 512
  };

  var els = {};
  var logoImage = null;

  /* ------------------------------------------------------------- DOM wiring */
  function collect() {
    els.tabs = document.querySelector("[data-type-tabs]");
    els.picker = document.querySelector("[data-type-picker]");
    els.fields = document.querySelector("[data-type-fields]");
    els.canvas = document.querySelector("[data-qr-canvas]");
    els.stage = document.querySelector("[data-preview-stage]");
    els.status = document.querySelector("[data-qr-status]");
    els.meta = document.querySelector("[data-qr-meta]");
    els.logoInput = document.querySelector("[data-logo-input]");
    els.logoSlot = document.querySelector("[data-logo-slot]");
    els.searchPicker = document.querySelector("[data-type-search]");
  }

  function renderTabs() {
    if (!els.tabs) return;
    var groups = {};
    TYPES.forEach(function (t) {
      if (!groups[t.group]) groups[t.group] = [];
      groups[t.group].push(t);
    });
    var html = "";
    Object.keys(groups).forEach(function (g) {
      html += '<div class="mobile-category-label">' + esc(g) + "</div>";
      html += '<div class="grid" style="grid-template-columns:1fr;gap:6px;max-height:220px;overflow-y:auto">';
      groups[g].forEach(function (t) {
        html += '<button type="button" class="dropdown-link" data-pick="' + t.id + '" style="width:100%">' +
          '<span class="dd-icon" style="background:' + t.color + '">' + t.icon + "</span>" +
          '<span style="min-width:0"><span class="dd-title">' + esc(t.label) + "</span>" +
          '<span class="dd-desc">' + esc(t.desc) + "</span></span></button>";
      });
      html += "</div>";
    });
    els.tabs.innerHTML = html;
    els.tabs.querySelectorAll("[data-pick]").forEach(function (b) {
      b.addEventListener("click", function () { selectType(b.getAttribute("data-pick")); });
    });
  }

  function renderFields() {
    if (!els.fields) return;
    var t = TYPE_MAP[state.type];
    var keys = (t && t.needs) || [];
    if (!keys.length) {
      els.fields.innerHTML = '<p class="field-hint">This type has no input fields — the payload is preset.</p>';
      return;
    }
    els.fields.innerHTML = keys.map(function (k) { return fieldHTML(k); }).join("");
    els.fields.querySelectorAll("[data-field]").forEach(function (input) {
      input.addEventListener("input", function () {
        state[input.getAttribute("data-field")] = input.value;
        clearFieldError(input);
        update();
      });
      input.addEventListener("blur", function () { validateField(input); });
    });
  }

  function fieldHTML(key) {
    var f = FIELDS[key];
    if (!f) return "";
    var id = "f_" + key;
    var common = 'id="' + id + '" data-field="' + key + '" class="' + (f.type === "select" ? "select" : f.type === "textarea" ? "textarea" : "input") + '"' +
      (f.required ? " required" : "") +
      (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "");
    var control;
    if (f.type === "select") {
      control = "<select " + common + ">" +
        f.options.map(function (o) {
          return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>";
        }).join("") + "</select>";
    } else if (f.type === "textarea") {
      control = "<textarea " + common + "></textarea>";
    } else {
      control = "<input type='" + f.type + "' " + common + ">";
    }
    return '<div class="field">' +
      '<label class="field-label" for="' + id + '">' + esc(f.label) +
      (f.required ? ' <span class="req">*</span>' : "") + "</label>" + control +
      '<p class="field-error">This field is required.</p></div>';
  }

  function setFieldValues() {
    if (!els.fields) return;
    els.fields.querySelectorAll("[data-field]").forEach(function (input) {
      var k = input.getAttribute("data-field");
      input.value = state[k] != null ? state[k] : "";
    });
  }

  function validateField(input) {
    var v = input.value.trim();
    var ok = v.length > 0;
    if (ok && input.type === "url") ok = /^https?:\/\/.+/.test(v) || /^[\w-]+(\.[\w-]+)+/.test(v);
    if (ok && input.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    input.classList.toggle("is-error", !ok);
    var err = input.closest(".field").querySelector(".field-error");
    if (err) err.classList.toggle("is-visible", !ok);
    return ok;
  }

  function clearFieldError(input) {
    input.classList.remove("is-error");
    var err = input.closest(".field").querySelector(".field-error");
    if (err) err.classList.remove("is-visible");
  }

  function validateAll() {
    if (!els.fields) return true;
    var ok = true;
    var firstBad = null;
    els.fields.querySelectorAll("[data-field]").forEach(function (input) {
      var field = FIELDS[input.getAttribute("data-field")];
      if (!field || !field.required) return;
      if (!validateField(input)) {
        if (ok) firstBad = input;
        ok = false;
      }
    });
    if (firstBad) firstBad.focus();
    return ok;
  }

  function selectType(id) {
    state.type = id;
    var t = TYPE_MAP[id];
    if (t) {
      // seed sensible defaults for the new type
      (t.needs || []).forEach(function (k) { if (state[k] == null) state[k] = ""; });
    }
    renderFields();
    setFieldValues();
    if (window.updatePreview) window.updatePreview();
    update();
  }

  /* --------------------------------------------------------------- rendering */
  function currentQR() {
    try {
      return window.QRCodeCore.create(buildPayload(), { ecLevel: state.ecLevel });
    } catch (e) {
      return null;
    }
  }

  function update() {
    var qr = currentQR();
    if (!qr) {
      if (els.status) {
        els.status.textContent = "Fill in the required fields to generate a QR code.";
        els.status.className = "preview-empty";
      }
      if (els.meta) els.meta.textContent = "";
      return;
    }
    draw(qr);
    if (els.meta) {
      els.meta.innerHTML =
        "Version <strong>" + qr.version + "</strong> · " + qr.size + "×" + qr.size +
        " modules · ECC <strong>" + qr.ecLevel + "</strong> · " + qr.mode + " encoding";
    }
  }

  function draw(qr) {
    var canvas = els.canvas;
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var target = state.size;
    canvas.width = target * dpr;
    canvas.height = target * dpr;
    canvas.style.aspectRatio = "1 / 1";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // fit the module grid into the canvas with an outer-shape clip
    var total = qr.size + state.margin * 2;
    var moduleSize = target / total;

    var opts = {
      moduleSize: moduleSize,
      margin: state.margin,
      foreground: state.fgColor,
      background: state.bgColor,
      transparentBackground: state.transparentBg,
      dotShape: state.dotShape,
      eyeShape: state.eyeShape,
      outerShape: state.outerShape,
      clear: true
    };
    if (logoImage && state.logoData) {
      opts.logoImage = logoImage;
      opts.logoScale = state.logoScale / 100;
      opts.logoPadding = 0.06;
    }
    window.QRCodeCore.render(ctx, qr, opts);

    if (els.stage) els.stage.classList.remove("has-empty");
    if (els.status) {
      els.status.style.display = "none";
    }
  }

  /* --------------------------------------------------------------- downloads */
  function downloadBlob(blob, filename) {
    if (window.ExportCore) return window.ExportCore.download(blob, filename);
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function stamp() {
    return "qrcode-" + state.type + "-" + Date.now();
  }

  /* Render the current QR into a fresh off-screen canvas at `px` pixels. */
  function renderTo(px) {
    var qr = currentQR();
    if (!qr) return null;
    var c = document.createElement("canvas");
    c.width = px;
    c.height = px;
    var total = qr.size + state.margin * 2;
    window.QRCodeCore.render(c.getContext("2d"), qr, {
      moduleSize: px / total,
      margin: state.margin,
      foreground: state.fgColor,
      background: state.bgColor,
      transparentBackground: state.transparentBg,
      dotShape: state.dotShape,
      eyeShape: state.eyeShape,
      outerShape: state.outerShape,
      logoImage: logoImage,
      logoScale: state.logoScale / 100,
      logoPadding: 0.06
    });
    return c;
  }

  function exportOptions(qr) {
    return {
      name: stamp(),
      background: state.bgColor,
      foreground: state.fgColor,
      transparent: state.transparentBg,
      title: "QR Code · " + state.type,
      caption: state.type,
      svg: function () {
        return window.QRCodeCore.toSVGPath(qr, {
          size: state.size,
          margin: state.margin,
          foreground: state.fgColor,
          background: state.bgColor,
          transparentBackground: state.transparentBg,
          dotShape: state.dotShape
        });
      },
      /* Vector EPS: one rect per run of dark modules, colours as 0–1 floats. */
      eps: {
        kind: "modules",
        get: function (r, c) { return !!qr.modules[r * qr.size + c]; },
        size: qr.size,
        margin: state.margin,
        unit: 8
      }
    };
  }

  /* Single entry point for PNG / PNG 2× / JPG / WEBP / PDF / SVG / EPS / print. */
  function exportAs(kind) {
    if (!validateAll()) { window.toast("Please fix the highlighted fields", "error"); return; }
    var qr = currentQR();
    if (!qr) return;
    var format = kind === "png2x" ? "png" : kind;
    var px = state.size * (kind === "png2x" ? 2 : 1);
    var opts = exportOptions(qr);
    opts.name = stamp() + (kind === "png2x" ? "-" + px + "px" : "");

    if (format === "print") {
      var pc = renderTo(px);
      if (pc) window.ExportCore.print(pc, { title: "QR Code", caption: state.type });
      return;
    }
    if (format === "svg" || format === "eps") {
      window.ExportCore.run(null, format, opts).catch(function (e) {
        window.toast("Export failed: " + e.message, "error");
      });
      return;
    }
    var canvas = renderTo(px);
    if (!canvas) return;
    window.ExportCore.run(canvas, format, opts).then(function (res) {
      if (res && res.format === "png" && kind === "png2x") {
        window.toast("PNG downloaded · " + px + "×" + px, "success");
      }
    }).catch(function (e) {
      window.toast("Export failed: " + e.message, "error");
    });
  }

  function exportPNG(scale) { exportAs(scale === 2 ? "png2x" : "png"); }
  function exportSVG() { exportAs("svg"); }
  function exportJPEG() { exportAs("jpg"); }
  function exportWEBP() { exportAs("webp"); }
  function exportPDF() { exportAs("pdf"); }
  function exportEPS() { exportAs("eps"); }
  function printQR() { exportAs("print"); }

  /* ------------------------------------------------------------ style panel */
  function syncControls() {
    var set = function(sel, v) { var el = document.querySelector(sel); if (el) el.value = v; };
    set("[data-ctl='ec']", state.ecLevel);
    set("[data-ctl='fg']", state.fgColor);
    set("[data-ctl='bg']", state.bgColor);
    set("[data-ctl='fgText']", state.fgColor.toUpperCase());
    set("[data-ctl='bgText']", state.bgColor.toUpperCase());
    set("[data-ctl='logoScale']", state.logoScale);
    set("[data-ctl='margin']", state.margin);
    set("[data-ctl='size']", state.size);
    var rv = document.querySelector("[data-ctl='logoScaleVal']");
    if (rv) rv.textContent = state.logoScale + "%";
    var mv = document.querySelector("[data-ctl='marginVal']");
    if (mv) mv.textContent = state.margin;
    document.querySelectorAll("[data-dot-shape]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-dot-shape") === state.dotShape);
    });
    document.querySelectorAll("[data-eye-shape]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-eye-shape") === state.eyeShape);
    });
    document.querySelectorAll("[data-outer-shape]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-outer-shape") === state.outerShape);
    });
    var tb = document.querySelector("[data-switch='transparentBg']");
    if (tb) tb.setAttribute("aria-checked", String(state.transparentBg));
  }

  function bindControls() {
    var bind = function(sel, fn, ev) {
      document.querySelectorAll(sel).forEach(function (el) {
        el.addEventListener(ev || "input", function () { fn(el.value, el); });
      });
    };

    bind("[data-ctl='ec']", function (v) { state.ecLevel = v; update(); }, "change");
    bind("[data-ctl='fgText']", function (v) {
      if (/^#[0-9a-f]{6}$/i.test(v)) { state.fgColor = v.toLowerCase(); syncControls(); update(); }
    });
    bind("[data-ctl='bgText']", function (v) {
      if (/^#[0-9a-f]{6}$/i.test(v)) { state.bgColor = v.toLowerCase(); syncControls(); update(); }
    });
    bind("[data-color='fg']", function (v) { state.fgColor = v; syncControls(); update(); });
    bind("[data-color='bg']", function (v) { state.bgColor = v; syncControls(); update(); });
    bind("[data-ctl='logoScale']", function (v) {
      state.logoScale = Number(v);
      var rv = document.querySelector("[data-ctl='logoScaleVal']");
      if (rv) rv.textContent = state.logoScale + "%";
      update();
    });
    bind("[data-ctl='margin']", function (v) {
      state.margin = Number(v);
      var mv = document.querySelector("[data-ctl='marginVal']");
      if (mv) mv.textContent = state.margin;
      update();
    });
    bind("[data-ctl='size']", function (v) { state.size = Number(v); update(); }, "change");

    document.querySelectorAll("[data-dot-shape]").forEach(function (b) {
      b.addEventListener("click", function () { state.dotShape = b.getAttribute("data-dot-shape"); syncControls(); update(); });
    });
    document.querySelectorAll("[data-eye-shape]").forEach(function (b) {
      b.addEventListener("click", function () { state.eyeShape = b.getAttribute("data-eye-shape"); syncControls(); update(); });
    });
    document.querySelectorAll("[data-outer-shape]").forEach(function (b) {
      b.addEventListener("click", function () { state.outerShape = b.getAttribute("data-outer-shape"); syncControls(); update(); });
    });

    var tb = document.querySelector("[data-switch='transparentBg']");
    if (tb) {
      tb.addEventListener("click", function () {
        state.transparentBg = !state.transparentBg;
        syncControls();
        update();
      });
    }

    document.querySelectorAll("[data-color-preset]").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var which = sw.getAttribute("data-color-preset");
        var hex = sw.getAttribute("data-hex");
        if (which === "fg") state.fgColor = hex; else state.bgColor = hex;
        syncControls();
        update();
      });
    });

    // logo upload
    if (els.logoInput) {
      els.logoInput.addEventListener("change", function () {
        var file = els.logoInput.files && els.logoInput.files[0];
        if (!file) return;
        if (!/^image\//.test(file.type)) { window.toast("Please upload an image file (PNG / JPG / SVG)", "error"); return; }
        if (file.size > 4 * 1024 * 1024) { window.toast("Image must be smaller than 4 MB", "error"); return; }
        var reader = new FileReader();
        reader.onload = function () {
          state.logoData = reader.result;
          var img = new Image();
          img.onload = function () {
            logoImage = img;
            renderLogoSlot();
            update();
            window.toast("Logo added at " + state.logoScale + "%", "success");
          };
          img.onerror = function () { window.toast("Could not read that image", "error"); };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }
    var rm = document.querySelector("[data-logo-remove]");
    if (rm) {
      rm.addEventListener("click", function () {
        state.logoData = null;
        logoImage = null;
        if (els.logoInput) els.logoInput.value = "";
        renderLogoSlot();
        update();
      });
    }

    // download buttons
    document.querySelectorAll("[data-download]").forEach(function (b) {
      b.addEventListener("click", function () {
        var kind = b.getAttribute("data-download");
        if (kind === "png") exportPNG(1);
        else if (kind === "png2x") exportPNG(2);
        else if (kind === "svg") exportSVG();
        else if (kind === "jpeg" || kind === "jpg") exportJPEG();
        else if (kind === "webp") exportWEBP();
        else if (kind === "pdf") exportPDF();
        else if (kind === "eps") exportEPS();
        else if (kind === "print") printQR();
        else if (kind === "copy") {
          if (navigator.clipboard) navigator.clipboard.writeText(buildPayload()).then(function () {
            window.toast("Payload copied to clipboard", "success");
          });
        }
      });
    });

    // reset
    var reset = document.querySelector("[data-reset]");
    if (reset) {
      reset.addEventListener("click", function () {
        state.fgColor = "#111111";
        state.bgColor = "#ffffff";
        state.dotShape = "rounded";
        state.eyeShape = "rounded";
        state.outerShape = "square";
        state.transparentBg = false;
        state.logoScale = 22;
        state.logoData = null;
        logoImage = null;
        state.margin = 4;
        if (els.logoInput) els.logoInput.value = "";
        renderLogoSlot();
        syncControls();
        update();
        window.toast("Design reset to defaults");
      });
    }

    // type search filter
    if (els.searchPicker) {
      els.searchPicker.addEventListener("input", function () {
        var q = els.searchPicker.value.toLowerCase().trim();
        els.tabs.querySelectorAll("[data-pick]").forEach(function (b) {
          var t = TYPE_MAP[b.getAttribute("data-pick")];
          b.hidden = q && (t.label + " " + t.desc + " " + t.id).toLowerCase().indexOf(q) < 0;
        });
      });
    }
  }

  function renderLogoSlot() {
    if (!els.logoSlot) return;
    if (state.logoData) {
      els.logoSlot.innerHTML =
        '<img src="' + state.logoData + '" alt="Uploaded logo" style="max-width:100%;max-height:56px;border-radius:8px">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-logo-remove style="margin-left:8px">Remove</button>';
      els.logoSlot.querySelector("[data-logo-remove]").addEventListener("click", function () {
        state.logoData = null;
        logoImage = null;
        if (els.logoInput) els.logoInput.value = "";
        renderLogoSlot();
        update();
      });
    } else {
      els.logoSlot.innerHTML = '<span class="field-hint" style="margin:0">No logo uploaded yet</span>';
    }
  }

  /* ---------------------------------------------------------------- analytics */
  function initAnalytics() {
    var card = document.querySelector("[data-analytics]");
    if (!card) return;
    var counters = card.querySelectorAll("[data-count-to]");
    var countersBlock = card.querySelectorAll("[data-counter]");
    var animate = function (el) {
      var target = Number(el.getAttribute("data-count-to"));
      var suffix = el.getAttribute("data-suffix") || "";
      var start = performance.now();
      var dur = 1200;
      function tick(now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        var v = target * eased;
        el.textContent = (target >= 1000 ? Math.round(v).toLocaleString("en-US") : Math.round(v * 10) / 10) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        if (en.target.hasAttribute("data-counter")) {
          en.target.querySelectorAll("[data-count-to]").forEach(animate);
        } else {
          animate(en.target);
        }
        io.unobserve(en.target);
      });
    }, { threshold: 0.25 });

    countersBlock.forEach(function (b) { io.observe(b); });
    counters.forEach(function (c) { io.observe(c); });

    // simulated live scan feed
    var feed = card.querySelector("[data-scan-feed]");
    if (feed) {
      var cities = ["Paris, FR", "New York, US", "Tokyo, JP", "São Paulo, BR", "Berlin, DE", "Singapore, SG", "London, UK", "Sydney, AU"];
      var devices = ["iPhone", "Android", "iPad", "Desktop"];
      var n = 0;
      setInterval(function () {
        if (document.hidden) return;
        var row = document.createElement("div");
        row.style.cssText = "display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13.5px";
        var c = cities[Math.floor(Math.random() * cities.length)];
        var d = devices[Math.floor(Math.random() * devices.length)];
        var ago = ++n;
        row.innerHTML = "<span>" + esc(c) + '</span><span class="muted">' + esc(d) + " · " + ago + "s ago</span>";
        feed.prepend(row);
        while (feed.children.length > 4) feed.lastChild.remove();
      }, 4200);
    }
  }

  /* ---------------------------------------------------------------- bootstrap */
  function boot() {
    var editor = document.querySelector("[data-qr-editor]");
    if (!editor) return;
    collect();
    renderTabs();
    renderFields();
    syncControls();
    renderLogoSlot();
    bindControls();

    // deep-link support: ?type=wifi&ssid=...
    var params = new URLSearchParams(location.search);
    var qtype = params.get("type");
    if (qtype && TYPE_MAP[qtype]) {
      state.type = qtype;
      (TYPE_MAP[qtype].needs || []).forEach(function (k) {
        var v = params.get(k);
        if (v) state[k] = v;
      });
      renderFields();
      setFieldValues();
    }

    update();

    var rerender = function () { update(); };
    window.addEventListener("themechange", rerender);
    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rerender, 180);
    });

    initAnalytics();
    window.updatePreview = update;
    window.qrState = state;
    window.qrPayload = buildPayload;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
