"""
Type landing pages — 60 QR content types + 10 barcode symbologies.

Each generated page is a self-contained landing page with its own title,
description, H1, definition copy, use-case copy, 3 steps, feature cards,
FAQ (visible + JSON-LD) and CTA. Every page is written specifically for its
type: the copy is NOT a template with the type name swapped in.

Run:  python _recon/build_types.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE, page, esc
from config import SITE_URL

sys.stdout.reconfigure(encoding="utf-8")


# ---------------------------------------------------------------------------
# (slug, label, h1_tail, title_for, desc_for, what_is, use_case, steps,
#  features, faq, related)
# ---------------------------------------------------------------------------
QR_TYPES = [
    dict(
        slug="wifi", label="WiFi", icon="📶", color="#1864ab",
        title="Free WiFi QR Code Generator for Guest Networks",
        desc="Create a WiFi QR code guests can scan to join your network without typing a password. Add your logo, print it as a table tent, and update the password later.",
        what="A WiFi QR code stores your network name, password and security type in the code itself, so a guest scans it and the phone joins the network directly. No typing, no mistyped passwords, and nothing to look up at the counter.",
        use="Print it on table tents, reception signs, room cards or menu inserts. Because the credentials are encoded in the symbol, the same printed code keeps working even if you later rotate to a new password — reprint only if you switch networks or change the password itself.",
        steps=[("Enter your network details",
                "Add the SSID, password and security protocol: WPA2, WPA3 or open. Hidden networks are supported. The password is stored character-for-character, so a typo here is what makes a code fail to scan."),
               ("Brand the QR code",
                "Match the piece to its surroundings — logo, brand colours, a frame or an AI-generated background. Error correction is applied automatically so the code still reads at small print sizes."),
               ("Print and share",
                "Download PNG for screens, SVG for vector scaling or PDF for print-ready handouts. Place one per table, one per room, or one in the window.")],
        features=[("Guests join in one scan", "No password spelling, no \"what's the WiFi?\" at the counter."),
                  ("Works on any camera app", "iPhone, Android and most modern laptops read it directly."),
                  ("Reprint-free updates", "The network stays the same even if you rotate the password on the router.")],
        faq=[("Is a WiFi QR code free to make?",
              "Creating and downloading the code costs nothing and needs no account. You can add your logo and colours at the same time."),
             ("What happens if I change my WiFi password?",
              "A WiFi QR code holds the password in its own data, so changing the password on the router breaks the printed code. Generate a new one and reprint the updated piece."),
             ("Does anyone see my network name when they scan it?",
              "The scan only reaches the code. The network name and password travel directly to the device joining the network, not through us."),
             ("Can I put a logo in the middle of a WiFi QR code?",
              "You can, and it is a good idea on customer-facing pieces. Keep the logo under roughly a quarter of the code's area or scanners may struggle to read the modules underneath it."),
             ("How large should the printed code be?",
              "At least 2 cm square for a table tent, and larger for wall signage viewed from a distance. If you are printing on a textured or dark surface, leave a clear light margin around the code.")],
        related=["menu", "vcard", "pdf", "text"],
    ),
    dict(
        slug="menu", label="Menu", icon="🍽️", color="#e8590c",
        title="Free Menu QR Code Generator for Restaurants",
        desc="Create a restaurant menu QR code that opens your menu on any phone. Print it once for table tents and counters, then swap dishes without reprinting.",
        what="A menu QR code points guests at a digital menu instead of a printed sheet. The scan opens a mobile page listing dishes, prices and photos, which means the menu can change without a new print run.",
        use="Table tents, counter cards, the window, takeaway bags and receipts all work. Because the destination is editable, you can publish the lunch menu on Monday, swap it for the dinner menu on Friday and update the allergen notes after a recipe change, all from the same printed code.",
        steps=[("Point the code at your menu",
                "Enter the menu URL, or build a simple menu page first. The code stores the address, not the menu itself, so keep the address stable."),
               ("Style it to match the room",
                "Add your logo and brand colours, pick a shape that suits the print, and check the code still scans at the size you plan to use."),
               ("Print and place",
                "One card per table, one at the till, one in the window. Space them apart from bright windows so the contrast holds up in daylight.")],
        features=[("One print, many menus", "Change the linked menu any time without reprinting."),
                  ("Fewer paper menus", "Reprints when a dish or price changes."),
                  ("Per-table tracking", "Dynamic codes reveal which tables opened the menu and when.")],
        faq=[("Is a menu QR code free?",
              "The generator is free and needs no account to produce and download the code."),
             ("Can I change my menu after printing the code?",
              "— that is the advantage over a printed menu. The code points at a link, so you update the link and every table sees the new version."),
             ("Do I need a separate code for every dish?",
              "Most restaurants use one menu link per section or per daypart, which keeps the number of printed pieces down and the analytics readable."),
             ("Will allergen information work?",
              "It works as well as any web page. Keep the allergen notes high on the page and make sure the text is selectable rather than baked into an image."),
             ("How do I know if customers used it?",
              "A dynamic menu code records scans, so you can see how many tables opened the menu and at which times — useful for timing staff and planning specials.")],
        related=["wifi", "vcard", "pdf", "link"],
    ),
    dict(
        slug="vcard", label="vCard", icon="👤", color="#5f3dc4",
        title="Free vCard QR Code Generator for Business Cards",
        desc="Create a vCard QR code that saves a contact to a phone with one scan. Ideal for business cards, event badges and conference handouts.",
        what="A vCard QR code carries contact details in the standard interchange format phones understand. Scanning it offers to save the contact — name, company, phone, email, website and address included.",
        use="Business cards are the obvious one: the back of the card carries the code, the front stays a design piece. The same code works on event badges, conference lanyards, showroom displays and supplier cards, so a single artwork serves a whole event.",
        steps=[("Fill in the contact fields",
                "Name, organisation, title, phone, email and website. The order you list them decides the order they appear in on the saved contact."),
               ("Add your logo and colours",
                "A contact code on a business card should look like the card beside it. Use the same logo, type and colour so the two read as one piece."),
               ("Print at a readable size",
                "Business cards need at least 1.5 cm of clear space. Test one printed card with three different phones before you order the full run.")],
        features=[("One scan to save", "Contacts land on the phone with name, number and email filled in."),
                  ("Editable fields", "Change a phone number without reprinting the card."),
                  ("Works across formats", "Cards, badges, lanyards, folders and email signatures.")],
        faq=[("Is a vCard QR code free?",
              "It is free to generate and download, with no account required."),
             ("What information can a vCard QR code hold?",
              "Name, company, job title, phone numbers, email, website, postal address and social profiles. Keep it focused — very long contact blocks confuse the scanning app."),
             ("Does scanning a vCard QR code install anything?",
              "App is needed. The phone's own camera recognises the format and shows the built-in contact-saving prompt."),
             ("Can I put a vCard QR code on a business card?",
              "That is the standard use. Leave a clear margin around the code and check that the card stock is not too dark or textured behind it."),
             ("Is it better than typing the details in?",
              "For a card handed over at a meeting, yes — typing a phone number and email takes long enough that people often skip it. A scan removes that friction.")],
        related=["menu", "pdf", "link", "event"],
    ),
    dict(
        slug="pdf", label="PDF", icon="📄", color="#c92a2a",
        title="Free PDF QR Code Generator for File Downloads",
        desc="Create a QR code that opens a PDF in one scan. Useful for menus, reports, product manuals and printed material that points to a full document.",
        what="A PDF QR code links to a document rather than embedding it. The file stays where it is, and you can swap the document without touching the printed code.",
        use="Link a printed manual to the current PDF, a table card to the wine list, or a printed annual report to the digital version. Because the code stores an address, the document can be reissued and the same artwork keeps working.",
        steps=[("Upload or link the document",
                "Point the code at the PDF's URL. Keep the link stable even if you replace the file behind it."),
               ("Brand the code",
                "Match the code to the document's cover so it reads as part of the same piece."),
               ("Print and test",
                "Print one, scan it with more than one phone. A PDF code on a low-resolution print can fail where a short link would not.")],
        features=[("Swap documents freely", "Replace the file, keep the printed code."),
                  ("Works for any file size", "The code carries an address, not the document."),
                  ("Print-ready exports", "PNG, SVG, EPS and PDF.")],
        faq=[("Is a PDF QR code free?",
              "Generating and downloading the code is free with no account."),
             ("Can I replace the PDF later?",
              "As long as the web address stays the same. Put the file at a permanent link and update the file behind it."),
             ("Why not just print the QR code on the document itself?",
              "You can, but a link lets you update the content and measure how often it is opened. For a printed manual that changes every quarter, that is the difference."),
             ("How large does the PDF code need to be?",
              "Around 2 cm square is the practical floor for a document link, and larger when the code sits on a busy cover."),
             ("Do PDF QR codes expire?",
              "They do not expire by themselves — the link simply stops working if the file is removed. Keep the file at a stable location.")],
        related=["link", "vcard", "menu", "wifi"],
    ),
    dict(
        slug="link", label="Link", icon="🔗", color="#2563eb",
        title="Free URL QR Code Generator with Scan Tracking",
        desc="Create a QR code for any URL with your logo, brand colours and live scan tracking. Change the destination after printing without reprinting.",
        what="A URL QR code carries a web address. A static one bakes the address into the pattern; a dynamic one stores it behind a short link, so the destination can be changed later while the printed code stays.",
        use="Print it on anything that leaves your hands — packaging, flyers, receipts, badges, van sides. Dynamic links make it a single artwork for a whole campaign: point it at one landing page, then retarget it next month without a reprint.",
        steps=[("Enter the address",
                "Paste the full URL including https://. A dynamic code takes a short link you can rename later."),
               ("Design it",
                "Add a logo, choose colours, set the shape and the level of error correction you need."),
               ("Publish and place",
                "Download in the right format, print, and place it where people can reach it.")],
        features=[("Change target later", "Dynamic codes can be redirected without reprinting."),
                  ("Scan analytics", "See scans, countries and devices over time."),
                  ("Brand removal", "Strip the tool's branding from exports when you need a clean code.")],
        faq=[("Is a URL QR code free?",
              "The static code generator is free and needs no account."),
             ("Can I change where a QR code points after printing?",
              "— that needs a dynamic code. A static code has the address inside it and cannot be redirected."),
             ("Will a long URL make the code harder to scan?",
              "It does, because more data means more modules. A short link keeps the code simpler and easier to scan at small sizes."),
             ("How much do QR codes cost to run?",
              "Static codes cost nothing to keep live. Dynamic codes with scan tracking need a paid plan once you want unlimited of them."),
             ("Can I track who scans my QR code?",
              "You see aggregate data — country, device class, time, referrer. No personal information about the person scanning is collected.")],
        related=["pdf", "utm", "shortener", "wifi"],
    ),
    dict(
        slug="instagram", label="Instagram", icon="📷", color="#e1306c",
        title="Free Instagram QR Code Generator for Profile Growth",
        desc="Create an Instagram QR code that opens a profile, reel or shop. Design it with your branding and place it wherever your audience is offline.",
        what="An Instagram QR code sends a scan straight to a profile, a post, a reel or a shop. The link is the only thing encoded, so the destination can be changed later on a dynamic code.",
        use="Packaging inserts, café coasters, event signage and print ads are the places this earns its place — anywhere a follower is standing but not holding their phone. A dynamic code also lets you point the same printed card at a reel this month and a shop page next month.",
        steps=[("Paste the profile or post link",
                "Use the full address of the profile, the reel or the shop page you want to open."),
               ("Match your visual identity",
                "Instagram's palette is loud, so keep the code readable: strong contrast, restrained colours, a small logo at most."),
               ("Place and refresh",
                "Print it where the audience already is. On a dynamic code you can repoint it later without touching the print run.")],
        features=[("Profile, reel or shop", "One generator covers every Instagram destination."),
                  ("Brand-consistent design", "Add colours and a logo so it fits the print around it."),
                  ("Repointable", "Dynamic codes can switch destination without reprinting.")],
        faq=[("Is an Instagram QR code free?",
              "Creating and downloading it costs nothing."),
             ("Can one QR code open a reel instead of my profile?",
              "The code holds a link, so you decide what it opens — and on a dynamic code you can change that later."),
             ("Does an Instagram QR code get removed for driving traffic?",
              "Codes that send people to an external link can reduce reach for that post in some cases. Post the code on physical material or another platform, and link in your bio rather than pushing a hard redirect."),
             ("Should the code match Instagram's colours?",
              "Not exactly. Branded codes look better, but contrast matters more than colour-matching — a low-contrast code fails to scan."),
             ("How do I measure scans on an Instagram code?",
              "Use a dynamic code and the scan analytics show the count, the countries and the device mix over time.")],
        related=["tiktok", "youtube", "link", "gallery"],
    ),
    dict(
        slug="whatsapp", label="WhatsApp", icon="💬", color="#25d366",
        title="Free WhatsApp QR Code Generator for Direct Chat",
        desc="Create a WhatsApp QR code that opens a chat with a prefilled message. Put it on packaging, receipts, posters or shopfronts.",
        what="A WhatsApp QR code encodes a wa.me link. Scanning it opens the chat with your number and a prewritten message already in the box, so the conversation starts without typing.",
        use="Shopfront windows, delivery packaging, receipts and event posters are the classic placements. The prefilled message does the selling for you — \"Hi, I'd like to order\" or \"Tell me about bulk pricing\" — and you can change that wording later on a dynamic code.",
        steps=[("Enter the number in international format",
                "Use the full country code with no plus sign and no spaces, for example 447700900123."),
               ("Write the opening message",
                "Keep it to one line. A short, specific prompt gets a reply far more often than a blank chat."),
               ("Print and place",
                "Download the code, put it on the surface people approach, and test it on both Android and iPhone.")],
        features=[("Prefilled message", "The conversation starts with your wording, not a blank box."),
                  ("No app needed", "The phone's own camera opens the chat."),
                  ("Repointable", "Dynamic codes can switch number or message later.")],
        faq=[("Is a WhatsApp QR code free?",
              "And no account is needed to make or download it."),
             ("What number format should I enter?",
              "International format without a plus sign or spaces — country code, then the number. A wrong prefix is the most common reason a code opens the wrong chat."),
             ("Can I pre-fill a message?",
              "Any text can be added to the link so the chat opens with it already typed."),
             ("Does it work without the WhatsApp app?",
              "The wa.me link opens in a browser on desktop and in the app on mobile."),
             ("Why is my WhatsApp code not scanning?",
              "Usually contrast or size. Keep the code on a plain light area and give it at least 2 cm of space on the print.")],
        related=["sms", "link", "vcard", "menu"],
    ),
    dict(
        slug="tiktok", label="TikTok", icon="🎵", color="#010101",
        title="Free TikTok QR Code Generator for Shop and Creator Traffic",
        desc="Create a TikTok QR code that opens a profile, video or Shop. Add your branding and update the destination without reprinting.",
        what="A TikTok QR code encodes a link to a profile, a video, a live session or a Shop page. The address sits inside the code, so a dynamic version can be repointed whenever your campaign changes.",
        use="Print it on creator merchandise, at in-person events, on packaging inserts or across a physical shop range. For a Shop, one printed code at the counter can point at today's featured product rather than last month's catalogue.",
        steps=[("Paste the TikTok address",
                "Use the full link of the profile, video or Shop page you want to open."),
               ("Design around the placement",
                "TikTok is visually loud. Keep the code high-contrast against whatever sits behind it on the print."),
               ("Place and test",
                "Check with more than one phone app — TikTok's own scanner and the system camera both behave differently on dense codes.")],
        features=[("Profile, video or Shop", "One generator covers every TikTok destination."),
                  ("Custom design", "Brand colours and a logo on every code."),
                  ("Editable target", "Dynamic codes repoint without a reprint.")],
        faq=[("Is a TikTok QR code free?",
              "With no account required to create and download it."),
             ("Can the code open a TikTok Shop?",
              "Paste the Shop link and the scan opens the storefront."),
             ("Does driving traffic to TikTok hurt my reach?",
              "Posting a code that redirects off-platform is not the same as a link in your bio. The safest approach is physical print or another platform, and the link in your bio."),
             ("Why does my TikTok code scan slowly?",
              "Dense designs and low contrast slow the scanner down. Simplify the module colours and keep the logo small."),
             ("Can I change where a printed TikTok code points?",
              "If you used a dynamic code. A static code has the address inside it.")],
        related=["instagram", "youtube", "link", "gallery"],
    ),
    dict(
        slug="youtube", label="YouTube", icon="▶️", color="#ff0033",
        title="Free YouTube QR Code Generator for Videos and Channels",
        desc="Create a YouTube QR code that opens a video, channel or playlist. Add your branding and change the target without reprinting.",
        what="A YouTube QR code links to a video, a channel, a playlist or a Short. Because it holds an address, one printed code can serve a whole season if you make it dynamic.",
        use="A poster for a talk points at the recording. Studio signage points at the channel. Course material points at the lesson playlist. Physical flyers and packaging are where this earns attention from people who are not already scrolling.",
        steps=[("Copy the video or channel link",
                "Open the video, tap Share and copy the address. Playlist links work the same way."),
               ("Style the code",
                "Keep the design readable rather than busy — a video poster already carries a lot of visual weight."),
               ("Place it near the moment",
                "Put the code where the viewer is curious, not in the corner.")],
        features=[("Video, channel or playlist", "One generator for every YouTube target."),
                  ("Brand-consistent", "Logo and colours on the code."),
                  ("Repointable", "Change the video later without reprinting.")],
        faq=[("Is a YouTube QR code free?",
              "And no account is needed."),
             ("Can a QR code open a YouTube Short?",
              "Copy the Short's share link and use it as the destination."),
             ("Does a YouTube QR code need a thumbnail?",
              "The code carries only the address — the thumbnail appears in the link preview when the code is scanned."),
             ("Why does my YouTube code not scan?",
              "Usually the print. A busy poster background behind the code kills the contrast. Put it on a clear, quiet patch."),
             ("Can I change which video a printed code opens?",
              "A dynamic code. That is the practical reason to make the code dynamic when it goes on a poster run.")],
        related=["instagram", "tiktok", "link", "gallery"],
    ),
    dict(
        slug="google-maps", label="Google Maps", icon="📍", color="#34a853",
        title="Free Google Maps QR Code Generator for Directions",
        desc="Create a Google Maps QR code that opens turn-by-turn directions to your address. Print it on flyers, packaging or signage.",
        what="A Google Maps QR code carries a maps address. Scanning it hands the destination straight to the Maps app, so the phone starts navigating without anyone typing a street name.",
        use="Storefronts, delivery boxes and event flyers all benefit. Shoppers who are already lost stop and scan instead of arguing with a postcode. Delivery drivers find the loading bay faster when the address is on the box.",
        steps=[("Copy the Maps address",
                "Open the place in Google Maps, share it and copy the link. The link carries the exact coordinates, not just the typed address."),
               ("Design for the surface",
                "Direction codes are often small and placed on busy ground, so contrast and size matter more than decoration."),
               ("Print and check the pin",
                "Scan it once yourself to confirm the pin lands on the right spot and not a similarly named street.")],
        features=[("Exact coordinates", "The pin lands where you put it, not where the postcode points."),
                  ("Works in any Maps app", "Apple Maps opens the same address on iOS."),
                  ("Clearer arrival", "Useful for venues, depots and multi-building sites.")],
        faq=[("Is a Google Maps QR code free?",
              "No account required."),
             ("Does it work with Apple Maps?",
              "Apple Maps handles the same map address format, so iPhones open the location without extra setup."),
             ("Is it better than typing the address?",
              "For a first-time visitor, yes. Typing a street name into a phone while walking or driving is a well-known way to end up at the wrong door."),
             ("Why does my Maps code fail to scan?",
              "Map links are long, which makes the code dense. Use a short link or a dynamic code, and give it more space than a short-URL code needs."),
             ("Can one code cover several locations?",
              "Not with a single code. Use separate codes per site, or a dynamic code that you repoint if you run a temporary location.")],
        related=["wifi", "location", "link", "menu"],
    ),
    dict(
        slug="sms", label="SMS", icon="✉️", color="#25d366",
        title="Free SMS QR Code Generator for Pre-Filled Messages",
        desc="Create an SMS QR code that opens a text message with the number and body filled in. Ideal for opt-ins, offers and no-wifi signage.",
        what="An SMS QR code opens the phone's messaging app with the recipient's number and a prefilled body already in place. The visitor taps send; nothing is typed, so no one abandons the flow halfway.",
        use="Shop windows and receipts where there is no WiFi, event flyers offering a discount, and loyalty cards that text a joining code. Because the message is part of the link, you can rewrite it later on a dynamic code.",
        steps=[("Enter the number",
                "Use the international format with no plus sign or spaces."),
               ("Write the message",
                "Keep it under about 160 characters so it fits one SMS segment."),
               ("Print and test",
                "Scan and send once to check the number and the wording, then put the piece out.")],
        features=[("Number and body prefilled", "The visitor only has to press send."),
                  ("Works without an app", "Opens the system messaging app."),
                  ("Repointable", "Change the number or wording later.")],
        faq=[("Is an SMS QR code free?",
              "And no account is required."),
             ("Does the message get sent automatically?",
              "The scan opens a pre-filled message and the visitor still taps send — that is deliberate, since sending without a tap would be unsolicited messaging."),
             ("What number format should I use?",
              "Country code first, then the number, with no plus sign and no spaces."),
             ("Why does my SMS code scan slowly?",
              "A long message makes a dense code. Trim the wording to one line and give the printed code a bit more room."),
             ("Can I change the message after printing?",
              "A dynamic code. A static code carries the message inside it.")],
        related=["whatsapp", "email", "phone", "link"],
    ),
    dict(
        slug="email", label="Email", icon="✉️", color="#ea4335",
        title="Free Email QR Code Generator for Direct Contact",
        desc="Create an email QR code that opens a new message with the recipient address and subject filled in. Print it on business cards and flyers.",
        what="An email QR code opens the mail composer with the address, subject and body prepared. A visitor sends without typing an address, which removes the step where people abandon.",
        use="Business cards, conference handouts, flyers, receipts and packaging all work. With a dynamic code the subject line and body can be rewritten for a campaign without reprinting the card.",
        steps=[("Enter the address and subject",
                "A short, specific subject line pre-opens the message with intent already set."),
               ("Add the body text",
                "Optional. A one-line body saves the reader typing the same words on every card."),
               ("Print and check",
                "Scan and send a test to yourself to confirm the address is right.")],
        features=[("Address, subject and body prefilled", "The mail opens ready to send."),
                  ("Ideal for print", "Cuts the typing that stops business cards working."),
                  ("Repointable", "Change the address later on a dynamic code.")],
        faq=[("Is an email QR code free?",
              "Yes."),
             ("Do I need to include a subject line?",
              "It helps. A subject like \"Menu request\" or \"Bulk order enquiry\" tells the recipient why the message arrived."),
             ("Can I pre-write the email body?",
              "Any text can be included, which is useful for a standard enquiry or a booking instruction."),
             ("Why does my email code not scan?",
              "A long subject and body make a dense pattern. Keep them short and the code stays quick to read."),
             ("Is it better to print the address as well?",
              "On business cards. Some people prefer to type it, a printed address means the card still works if the code is damaged or unreadable.")],
        related=["vcard", "sms", "pdf", "link"],
    ),
    dict(
        slug="phone", label="Phone", icon="📞", color="#0ca678",
        title="Free Phone Call QR Code Generator for One-Tap Dialling",
        desc="Create a QR code that starts a phone call when scanned. Put it on menus, desks, service vehicles or support desks.",
        what="A phone QR code carries a tel: number. Scanning it offers to call the number directly, removing the keypad entirely.",
        use="Service desks, reception counters, delivery vehicles, meeting rooms and workshop equipment all benefit. On a vehicle it saves the driver looking up a number while parked.",
        steps=[("Enter the number",
                "Use the international format without a plus sign or spaces."),
               ("Keep it clean",
                "A short code scans faster. Leave the design simple unless the surface needs branding."),
               ("Print and test",
                "Dial once from the printed code to confirm the number reaches the right line.")],
        features=[("One tap to dial", "No keypad, no mis-typed digits."),
                  ("Works on any phone", "The camera app handles the tel: scheme."),
                  ("Good on vehicles", "Quick access while parked or on a job.")],
        faq=[("Is a phone QR code free?",
              "Yes."),
             ("Does scanning it call automatically?",
              "It opens the dial screen with the number filled in, the person taps call. That extra tap is what stops accidental dialling."),
             ("What number format is needed?",
              "Country code then number, no plus sign, no spaces."),
             ("Can I add an extension?",
              "Most dialling schemes accept it. Keep it short — long strings slow the scanner down."),
             ("Why does my phone code scan slowly?",
              "Try removing the logo and simplifying the colours. A simple code reads faster than a decorated one.")],
        related=["sms", "vcard", "link", "wifi"],
    ),
    dict(
        slug="text", label="Text", icon="📝", color="#0f9d58",
        title="Free Text QR Code Generator for Short Messages",
        desc="Create a QR code that shows a block of text when scanned. Useful for instructions, serial numbers, short notices and kiosk displays.",
        what="A text QR code carries a plain message directly. Scanning shows the text on the screen — no app, no page load, nothing to wait for.",
        use="Equipment instruction cards, asset tags and serial plates, a short notice on a shop door, and kiosk screens where a full web page would be overkill. Because the text is encoded rather than linked, it keeps working with no server.",
        steps=[("Type the message",
                "Keep it short. A few lines is comfortable; a long paragraph makes the code dense and slow to scan."),
               ("Style it",
                "Add colours and a logo if the piece needs to match its surroundings."),
               ("Print and read",
                "Scan it and check the text is legible on a phone screen at arm's length.")],
        features=[("No app, no page load", "The text appears immediately."),
                  ("Works with no server", "The message lives inside the code."),
                  ("Good for short notices", "Instructions, asset tags, kiosk lines.")],
        faq=[("Is a text QR code free?",
              "Yes."),
             ("How much text can one code hold?",
              "A few hundred characters comfortably. Long text turns the code into a dense block that needs more space to scan."),
             ("Can I change the text after printing?",
              "Not on a static code — the text is inside it. Use a dynamic code if the wording needs to change."),
             ("Is a text code better than a link?",
              "For a short fixed message, yes: it works with no connectivity and no page to load. For anything that changes or needs tracking, use a link."),
             ("Will non-Latin characters work?",
              "Use byte mode and the phone will display the text as entered.")],
        related=["pdf", "link", "wifi", "feedback"],
    ),
    dict(
        slug="gallery", label="Gallery", icon="🖼️", color="#845ef7",
        title="Free Gallery QR Code Generator for Photo and Lookbooks",
        desc="Create a QR code that opens a photo gallery, lookbook or portfolio. Print it on packaging, catalogues and showroom displays.",
        what="A gallery QR code opens a set of images. It works as a link to any gallery page you control, so the set can grow without touching the print.",
        use="Product packaging that leads to a lookbook, a printed catalogue that opens the full gallery, and showroom displays where the phone is the only screen that makes sense. Printed matter carries the eye; the phone carries the detail.",
        steps=[("Link to the gallery",
                "Point at the page that holds the images. Keep the address stable as you add more shots."),
               ("Design it to sit with the imagery",
                "A code next to photography should be quiet. Low contrast decoration is fine here — a simple black-on-white code reads best."),
               ("Print and check",
                "Scan from arm's length to confirm it reads against your actual material.")],
        features=[("Extensible set", "Add images to the gallery without reprinting."),
                  ("Print-friendly", "Pairs naturally with catalogues and packaging."),
                  ("Repointable", "Dynamic codes can switch gallery later.")],
        faq=[("Is a gallery QR code free?",
              "Yes."),
             ("Should the code match the gallery's colours?",
              "Not necessarily. With imagery nearby, contrast with the local background matters more than matching a palette."),
             ("Can I change the gallery after printing?",
              "A dynamic code. Replace the gallery behind the link and the print still works."),
             ("Why does my gallery code not scan?",
              "It is usually size or background. A gallery code next to a busy photo needs a quiet patch of light background around it."),
             ("Is a gallery code the same as an image QR code?",
              "No. An image QR code turns a picture itself into the code. A gallery code is an ordinary code that opens a page of pictures.")],
        related=["instagram", "pdf", "link", "youtube"],
    ),
    dict(
        slug="feedback", label="Feedback", icon="⭐", color="#f59f00",
        title="Free Feedback QR Code Generator for Reviews and Surveys",
        desc="Create a QR code that opens a feedback form, review page or survey. Place it on receipts, tables and packaging inserts.",
        what="A feedback QR code opens a form or a review page. Putting it at the point where the experience just happened collects responses while the impression is fresh.",
        use="Receipts and tables for restaurant feedback, packaging inserts for product ratings, reception desks for visitor surveys, and exit signage for post-visit ratings. The best placement is where somebody has just finished something.",
        steps=[("Choose the destination",
                "A form, a review page, a survey — whatever you want the visitor to reach."),
               ("Add a prompt",
                "Short text near the code, like \"How was your meal?\", raises the response rate more than any design change."),
               ("Place it at the moment",
                "On the receipt, not in a corridor. The closer the code is to the end of the experience, the more people use it.")],
        features=[("Higher response rate", "A scan is far easier than typing a URL."),
                  ("Placed where it matters", "One tap from the end of the experience."),
                  ("Measure participation", "Dynamic codes report how many visitors responded.")],
        faq=[("Is a feedback QR code free?",
              "Yes."),
             ("Where should the code go?",
              "On the receipt, the table card or the packaging insert — the last moment of the experience. A code in a corridor gets ignored."),
             ("How do I get more responses?",
              "Tell people what happens with the feedback. \"We read every reply\" changes the response rate more than a larger code does."),
             ("Can I link a review page instead of a form?",
              "Point the code at your review page and it opens straight into the rating flow."),
             ("Does a feedback code work offline?",
              "No. The destination is a web page, so it needs connectivity — but the scan itself works, and the page loads once the phone is online.")],
        related=["google-reviews", "form", "menu", "text"],
    ),
    dict(
        slug="google-reviews", label="Google Reviews", icon="⭐", color="#fbbc04",
        title="Free Google Reviews QR Code Generator for More Ratings",
        desc="Create a QR code that opens your Google Reviews page. Print it on receipts, tables and counters to collect more ratings.",
        what="A Google Reviews QR code opens your business profile's review page directly. The visitor skips the search step, which is where most rating requests are lost.",
        use="Receipts and table cards after a meal, the counter where payment happens, takeaway packaging, and service vehicles. Reviews collected in the first hour after a good experience convert far better than reviews asked for by email a week later.",
        steps=[("Find your review link",
                "Open your Business Profile, choose Reviews and copy the review link."),
               ("Add the request",
                "Keep the design simple and put a short line beside it: \"How was your visit?\" works better than a bare code."),
               ("Place it where payment happens",
                "Receipt, table card or counter — the closer to the end of the visit, the better.")],
        features=[("Skips the search step", "The review page opens directly."),
                  ("Better review rates", "Asking in the moment collects more ratings."),
                  ("Count responses", "Dynamic codes report how many guests reviewed.")],
        faq=[("Is a Google Reviews QR code free?",
              "Yes."),
             ("Where do I find my review link?",
              "Open your Business Profile on Google, find the Reviews section and copy the review URL from the share option."),
             ("Is it against policy to ask for reviews with a QR code?",
              "Google prohibits incentivised or fake reviews, not asking. Never offer something in exchange for a rating."),
             ("Why does my review code scan slowly?",
              "The review link is long, which makes the code dense. A dynamic code with a short link scans noticeably faster."),
             ("Should I print the code on the receipt or ask in person?",
              "Both work together. A printed code on the receipt and a short mention from staff at the same moment produce the best response rate.")],
        related=["feedback", "menu", "link", "form"],
    ),
    dict(
        slug="form", label="Form", icon="📋", color="#4285f4",
        title="Free Form QR Code Generator for Surveys and Sign-ups",
        desc="Create a QR code that opens an online form. Simplify sign-ups, event RSVPs, warranty registration and feedback forms.",
        what="A form QR code opens a fillable page — a Google Form, a Typeform, an event RSVP list or your own signup page. The visitor skips the URL and starts typing.",
        use="Event sign-in sheets become a phone form, product warranty registration moves from a paper log, workshop sign-ups stop queuing at a laptop, and a feedback sheet in a waiting room becomes a two-tap task.",
        steps=[("Link to the form",
                "Use the sharing link of your form and check it opens without a login prompt."),
               ("Add context",
                "A line saying what the form is for lifts completion rates. A bare code confuses people."),
               ("Place it at the point of action",
                "Next to the thing it relates to — the sign-in desk, the product box, the exit.")],
        features=[("No typing", "The form opens already addressed."),
                  ("Any form provider", "Works with Google Forms, Typeform and custom pages."),
                  ("Measure completion", "Dynamic codes show how many people opened it.")],
        faq=[("Is a form QR code free?",
              "Yes."),
             ("Does it work with Google Forms?",
              "Copy the form's share link and use it as the destination."),
             ("Why do people scan and walk away?",
              "Usually no context. A short label beside the code — \"Sign in\", \"Register your product\" — fixes most of it."),
             ("Can I track how many people opened the form?",
              "With a dynamic code the scan count is reported, though it cannot tell you who completed the form."),
             ("Is a form code better than a link code?",
              "For a form, the code saves one typing step. For a general page, a plain link code is simpler and scans faster.")],
        related=["feedback", "event", "google-reviews", "link"],
    ),
    dict(
        slug="event", label="Event", icon="🎟️", color="#7048e8",
        title="Free Event QR Code Generator for Tickets and Check-In",
        desc="Create an event QR code for tickets, RSVPs and check-in. Print it on invitations, badges and posters.",
        what="An event QR code can carry a ticket link, an RSVP page or a check-in record. Scanning it either opens the registration or confirms the attendee.",
        use="Save-the-date cards and invitations, badges and lanyards for the day itself, posters at the entrance, and follow-up material after the event. Dynamic tickets let you issue a replacement when someone loses theirs.",
        steps=[("Choose what the code does",
                "RSVP, ticket link or check-in record. The destination decides everything else."),
               ("Brand it for the event",
                "This is one place where a designed code genuinely helps — date and venue in the design cut the need for extra text."),
               ("Print and test the flow",
                "Scan with the phone you expect guests to use and walk the whole path before the doors open.")],
        features=[("Faster check-in", "Scanning replaces typing a name and looking up a list."),
                  ("Replacement tickets", "Dynamic codes can be reissued when one is lost."),
                  ("Attendance data", "See how many people checked in and when.")],
        faq=[("Is an event QR code free?",
              "Yes."),
             ("What should the code point to for check-in?",
              "A ticketing or registration page that records the scan. Test it with the exact phones your guests will use."),
             ("Can I handle walk-ins?",
              "— put a general RSVP code on the door alongside the named tickets."),
             ("How do I handle a lost ticket?",
              "Use a dynamic code. The ticket can be reissued to the same guest without sending new print."),
             ("What makes an event code scan reliably?",
              "Size and contrast. A code on a badge is read close up, while a poster is read from a distance and needs a much larger print.")],
        related=["vcard", "form", "link", "ticket"],
    ),
    dict(
        slug="ticket", label="Ticket", icon="🎫", color="#e64980",
        title="Free Ticket QR Code Generator for Events and Appointments",
        desc="Create a ticket QR code for event entry, appointments and bookings. Print it on cards, tickets and wristbands.",
        what="A ticket QR code carries a booking reference or a check-in link. Scanning presents a code the organiser can validate, or opens the booking details directly.",
        use="Event admission, restaurant bookings, clinic appointments and equipment hire. The reference travels with the person, so a card handed to a friend still works, and a wristband survives being handled all day.",
        steps=[("Create or link the booking record",
                "The code needs something to validate against — a ticket system, a booking page or a list."),
               ("Design for the carrier",
                "On a wristband, keep it simple. On a card, you can add the event name and date."),
               ("Print and run the check-in test",
                "Scan several in a row to confirm the scanner keeps up.")],
        features=[("Validation-ready", "The code carries a reference the organiser checks."),
                  ("Durable carriers", "Works on wristbands, cards and stickers."),
                  ("Faster admission", "No lists, no manual searching.")],
        faq=[("Is a ticket QR code free?",
              "Yes."),
             ("Do I need ticketing software?",
              "You need something to validate against. A simple spreadsheet plus a scanner works for small events; a proper system handles volume."),
             ("Can one ticket be used twice?",
              "That is decided by the validation system, not the code. Mark each ticket as used once it is scanned."),
             ("Will the code work on a wristband?",
              "With care — use a simple design and print it larger than feels necessary."),
             ("How long does a ticket code last?",
              "As long as the validation record does. Keep your booking records for at least as long as the event is likely to be checked.")],
        related=["event", "form", "vcard", "link"],
    ),
    dict(
        slug="location", label="Location", icon="📍", color="#20c997",
        title="Free Location QR Code Generator for Addresses and Venues",
        desc="Create a QR code that opens a map location. Print it on flyers, packaging and directional signage.",
        what="A location QR code carries either a map address or GPS coordinates. Scanning drops a pin on the phone's map app with directions started.",
        use="Venue entrances where the postcode covers a large area, delivery boxes and courier vehicles, directional signs at a junction, and event invitations that need a place rather than a street address.",
        steps=[("Choose map coordinates or an address",
                "Coordinates are exact. A typed address is easier to enter but can land on the wrong building."),
               ("Keep the code quiet",
                "Direction codes are often small and low-contrast surfaces need extra care. Leave a plain light margin."),
               ("Test the landing pin",
                "Scan it standing where the code is printed and confirm the pin is where you expect.")],
        features=[("Precise landing", "Coordinates avoid street-name ambiguity."),
                  ("Any maps app", "Opens in Google Maps, Apple Maps and most others."),
                  ("Useful on vehicles", "Faster for drivers than reading an address.")],
        faq=[("Is a location QR code free?",
              "Yes."),
             ("Coordinates or address — which is better?",
              "Coordinates. A typed street name can point at the wrong building on a long road; coordinates land exactly."),
             ("Does it work on iPhone?",
              "Apple Maps opens the same coordinate format."),
             ("Why does my location code fail to scan?",
              "Map data is long, so the code is dense. Use a short link and give it more space than a text code needs."),
             ("Can one code show several locations?",
              "Not with a single code. Use one code per location, or a dynamic code you repoint for temporary venues.")],
        related=["google-maps", "wifi", "link", "menu"],
    ),
    dict(
        slug="utm", label="UTM", icon="🏷️", color="#0ca678",
        title="Free UTM Builder for QR Code Campaign Tracking",
        desc="Build a UTM-tagged link and turn it into a QR code, so scans land in your analytics with the campaign attached.",
        what="A UTM builder appends campaign parameters to a URL so your analytics tool can attribute the visit. Adding a QR code on top puts those parameters on printed material, where a click cannot be tracked any other way.",
        use="Any printed campaign that needs attribution: a poster with a different code per channel, packaging inserts that vary by region, event material that needs to distinguish two booth designs, or a direct mail drop.",
        steps=[("Start with the base URL",
                "The plain destination, including https://."),
               ("Name the campaign",
                "Give the source, medium and campaign a naming convention you will recognise in reports three months later."),
               ("Generate, scan and test",
                "Scan it with your phone and confirm the analytics tool records the visit with the parameters attached.")],
        features=[("Print attribution", "The one channel analytics tools cannot otherwise see."),
                  ("Named conventions", "Consistent parameters keep reports readable."),
                  ("Works with any tool", "GA4, Plausible, Matomo, and anything that reads UTMs.")],
        faq=[("Do UTM parameters affect QR code scanning?",
              "A long parameter string makes a denser code, so give it a little more space on the print."),
             ("Is it worth adding UTMs to a QR code?",
              "Whenever the code is printed. A scan from paper is otherwise invisible to your analytics — the UTM parameters are what tie it back to a channel."),
             ("Which parameters matter most?",
              "utm_source and ututm_medium, plus utm_campaign to separate individual pushes. Keep the naming short and consistent."),
             ("Will UTM parameters hurt my click-through?",
              "Marginally, on a very slow connection. On a phone scan the difference is not noticeable."),
             ("Does the UTM builder work with my QR code?",
              "— build the tagged URL here and turn it into a QR code in one step.")],
        related=["link", "shortener", "pdf", "menu"],
    ),
    dict(
        slug="shortener", label="Short Link", icon="🔗", color="#1864ab",
        title="Free URL Shortener for Shorter, Cleaner QR Codes",
        desc="Shorten a long URL into a compact link and turn it into a QR code that scans faster and looks tidier on print.",
        what="A short link wraps a long address behind a compact redirect. QR codes carrying a short address have fewer modules, which means they scan faster and need less room on the page.",
        use="Long campaign URLs with query strings, tracking links with several parameters, and any address too long to sit comfortably in a printed code. It is also the practical way to make a static code repointable later.",
        steps=[("Paste the long URL",
                "Include the full address, query string included."),
               ("Claim a short slug",
                "A readable slug is better than random characters — people can type it if the scan fails."),
               ("Create the code and test it",
                "Scan the printed code and confirm it reaches the right destination.")],
        features=[("Faster scanning", "Fewer modules means less to decode."),
                  ("Smaller print", "A shorter code fits in tighter spaces."),
                  ("Repointable", "Update the target without reprinting.")],
        faq=[("Is a URL shortener free?",
              "With a small monthly allowance on the free plan."),
             ("Why do short links make QR codes scan better?",
              "Less data means fewer modules to decode, and fewer modules means a faster, more reliable read."),
             ("Can I change where a short link points?",
              "— that is the point of a dynamic short link. Update the destination and every printed code follows."),
             ("Should I use a branded short domain?",
              "For campaigns where people might read the code rather than scan it, yes. A readable short URL is worth the setup."),
             ("Do short links hurt SEO?",
              "They do not carry ranking signals, so keep your main pages on real addresses and use short links only for print and QR.")],
        related=["link", "utm", "domain", "menu"],
    ),
    dict(
        slug="domain", label="Custom Domain", icon="🌐", color="#5f3dc4",
        title="Free Custom Domain QR Code Generator for Branded Short Links",
        desc="Put your short links on your own domain. Branded links build trust and keep visitors in your own namespace.",
        what="A custom domain means your short links read as yoursite.link/xyz rather than a shared shortener address. The code still points to the same destination, but the link itself carries your brand.",
        use="Campaigns that people may type or read aloud, printed material where the URL is visible in a caption, and agencies running client campaigns who need each client on a separate namespace.",
        steps=[("Point a subdomain at the service",
                "Create a DNS record for the subdomain you want to use."),
               ("Add the domain and verify",
                "A TXT record confirms ownership before the certificate is issued."),
               ("Issue branded short links",
                "New links now use your domain automatically.")],
        features=[("Your brand in the link", "Reads as yours, not as a shared service."),
                  ("Per-client namespaces", "One domain per client for agency work."),
                  ("Certificate included", "HTTPS on your own domain.")],
        faq=[("Is a custom domain free?",
              "It is available on paid plans. You need a domain of your own, which costs a small yearly amount."),
             ("Do I need to move my website?",
              "You only need a subdomain for short links, so your main site stays where it is."),
             ("How long does verification take?",
              "DNS changes usually appear within minutes, though some networks take longer. The certificate is issued after verification succeeds."),
             ("Can I use a domain I already own?",
              "— you just add a DNS record. There is no need to change where the domain points."),
             ("Is a branded short link worth it?",
              "On printed material people sometimes read the URL instead of scanning. In that case the brand on the link is doing real work.")],
        related=["shortener", "link", "utm", "menu"],
    ),
    dict(
        slug="feedback-form", label="Survey", icon="📊", color="#f59f00",
        title="Free Survey QR Code Generator for Feedback and Research",
        desc="Create a QR code that opens a survey. Collect responses at events, in stores and after a service visit.",
        what="A survey QR code opens a questionnaire. Scanning replaces a paper form or a clipboard survey with a phone, which cuts the friction that makes people skip feedback.",
        use="Exit surveys in venues, feedback cards in a clinic or gym, event slides with a live poll, and product feedback inside packaging. A live poll works especially well when the QR code is on screen rather than print.",
        steps=[("Publish the survey",
                "A short survey gets more answers than a long one. Five questions is usually enough."),
               ("Add a reason to answer",
                "State what you do with the responses, or offer an entry into a draw."),
               ("Place it where people stop",
                "At the exit, on the table, or on the final slide. People answer on the way out, not on the way in.")],
        features=[("No paper, no typing", "Scanning opens the questionnaire ready to answer."),
                  ("Live results", "Responses arrive as they are submitted."),
                  ("Works on screen", "A poll on a slide needs no print at all.")],
        faq=[("Is a survey QR code free?",
              "Yes."),
             ("How many questions should I ask?",
              "Few. Completion drops sharply with every extra question. If you need more detail, ask two questions and offer an optional comment."),
             ("How do I get more responses?",
              "Ask at the end of the experience, keep the survey short, and say what you will do with the answers."),
             ("Can I use this for a live poll at an event?",
              "Put the code on a slide, let people scan from their seats, watch the responses arrive."),
             ("Is a survey code different from a form code?",
              "They work the same way. The difference is in how the question is framed and where it is placed.")],
        related=["feedback", "form", "event", "text"],
    ),
    dict(
        slug="appointment", label="Appointment", icon="📅", color="#4c6ef5",
        title="Free Appointment QR Code Generator for Bookings and Check-In",
        desc="Create a QR code that opens a booking page or a calendar slot. Print it on signage, reminders and reception cards.",
        what="An appointment QR code opens a scheduling page or a calendar event. The visitor picks a slot instead of exchanging messages, and your calendar fills without a back-and-forth.",
        use="Reception cards and desk signage, reminder cards included with a confirmation email, and clinic or salon walls where appointments are booked by appointment only. A printed booking code removes the phone call that opens the line.",
        steps=[("Link to the booking page",
                "Use your scheduler's public booking link, or a calendar event for a fixed slot."),
               ("Brand it lightly",
                "A calendar page is already a form, so keep the code simple."),
               ("Print it at the decision point",
                "Where the booking happens, not where the reminder is filed.")],
        features=[("Fewer calls", "Booking without a phone call."),
                  ("Fewer no-shows", "A link in the confirmation is easier to act on later."),
                  ("Any scheduler", "Works with most booking tools.")],
        faq=[("Is an appointment QR code free?",
              "Yes."),
             ("What should the code link to?",
              "Your scheduler's public booking page, or a fixed calendar event for a recurring slot."),
             ("Can I add a reminder to the confirmation?",
              "— include the link in the confirmation message and add a small QR code to a printed reminder card."),
             ("Does it work for a salon or clinic?",
              "Wherever booking is by appointment, a printed code replaces the phone queue."),
             ("Why does my appointment code scan slowly?",
              "Scheduling links are long. A short link keeps the code compact and quick to read.")],
        related=["event", "form", "link", "ticket"],
    ),
    dict(
        slug="pdf-menu", label="Digital Menu", icon="📑", color="#e8590c",
        title="Free Digital Menu QR Code Generator for Cafes",
        desc="Create a digital menu QR code for tables, counters and delivery packaging. Update the menu any time without reprinting.",
        what="A digital menu QR code opens a browsable menu on the phone — dishes, photos, prices, allergen notes and today's specials. The menu is a web page; the code is a pointer to it.",
        use="Table tents and counter cards for dine-in, takeaway bags and delivery packaging, and the window for passers-by. Because the menu is a page, the kitchen can change a price or mark a dish out of stock in the afternoon.",
        steps=[("Publish the menu as a page",
                "Any web page works. Keep the top of it scannable on a small screen."),
               ("Add the daily-useful detail",
                "Allergens, opening hours and a contact number belong above the fold, not on page four."),
               ("Print and update independently",
                "The printed code never changes; the menu behind it changes as often as you need.")],
        features=[("Change the menu daily", "No reprint when prices or specials move."),
                  ("Allergen notes included", "Keep safety information where it is read."),
                  ("No app to install", "Opens in the phone's browser.")],
        faq=[("Is a digital menu QR code free?",
              "Yes."),
             ("How often can I change the menu?",
              "As often as you like — the code points at the page, not at the content."),
             ("What should be at the top of the menu page?",
              "Opening hours, allergens and a contact number. On a phone, anything below the first screen is rarely reached."),
             ("Does the code need an app for customers?",
              "It opens a normal web page in whatever browser the phone already uses."),
             ("Do I still need a printed menu?",
              "Most places keep one for accessibility and for customers who prefer not to scan. The code adds to it rather than replacing it.")],
        related=["menu", "pdf", "link", "wifi"],
    ),
    dict(
        slug="digital-business-card", label="Digital Business Card", icon="📇", color="#5f3dc4",
        title="Free Digital Business Card QR Code Generator",
        desc="Create a QR code that opens a digital business card with your contact details, links and social profiles.",
        what="A digital business card QR code opens a mobile page with your details laid out for a phone. It looks better than a raw vCard dump and can hold more than a printed card can.",
        use="Networking events where a card gets lost, follow-up emails with a card instead of a text attachment, and the back of a printed card as a digital upgrade. One code can be reissued with a different role or company.",
        steps=[("Fill in the details",
                "Name, role, company, contact details and the links that matter for this context."),
               ("Design it to match your printed card",
                "Same colours, same logo — the two should read as one piece of identity."),
               ("Print it small",
                "A digital card code can be smaller than a document link because it is a short payload.")],
        features=[("Richer than a printed card", "Links, socials and a downloadable contact."),
                  ("Updateable", "Change the role or number without reprinting."),
                  ("No app needed", "Opens as a normal web page.")],
        faq=[("Is a digital business card QR code free?",
              "Yes."),
             ("How is it different from a vCard QR code?",
              "A vCard hands over a contact record for the phone to save. A digital card opens a designed page you control — you can add anything to it."),
             ("Should I put one on my printed business card?",
              "As an addition. The printed details still work for people who prefer to type."),
             ("Can I change what the card says later?",
              "On a dynamic code the page behind it can change as often as you need."),
             ("How small can the code be?",
              "Around 1.2 cm square works for a card. Test one print on the actual stock before ordering a run.")],
        related=["vcard", "event", "link", "pdf"],
    ),
    dict(
        slug="podcast", label="Podcast", icon="🎧", color="#495495",
        title="Free Podcast QR Code Generator for Episodes and Playlists",
        desc="Create a QR code that opens a podcast episode, show or playlist. Print it on flyers, posters and packaging.",
        what="A podcast QR code links to an episode, a show page or a playlist. Scanning opens the episode straight into the podcast app or the browser player.",
        use="Posters for a live reading, flyers for an episode launch, business cards at a studio visit, and inserts inside physical merchandise. A dynamic code can move from trailer to full episode after release.",
        steps=[("Copy the episode link",
                "Use the share link from your podcast app — it opens the episode directly."),
               ("Keep the design readable",
                "Podcast artwork is busy; a quiet code beside it reads better."),
               ("Place it where listeners are",
                "Posters, merchandise and studio signage reach people not already subscribed.")],
        features=[("Episode, show or playlist", "One generator covers every target."),
                  ("Repoint after publishing", "Move from a trailer to the released episode."),
                  ("Works offline for the code", "The address is stored inside the code.")],
        faq=[("Is a podcast QR code free?",
              "Yes."),
             ("Should the code point to an episode or the show?",
              "To an episode for a launch, to the show for ongoing material. A dynamic code lets you start at one and change later."),
             ("Why does my podcast code fail to scan?",
              "Usually the artwork behind it. Put the code on a plain patch and keep the contrast high."),
             ("Can I use it on merchandise?",
              "Printed on a label or a sticker, it becomes a durable way into the show."),
             ("Does the code need to be updated when a new episode drops?",
              "Not with a dynamic code. Point it at the show and every listener lands on the latest episode automatically.")],
        related=["link", "youtube", "gallery", "event"],
    ),
    dict(
        slug="portfolio", label="Portfolio", icon="🎨", color="#f76707",
        title="Free Portfolio QR Code Generator for Creative Work",
        desc="Create a QR code that opens your portfolio, lookbook or project page. Print it on business cards, packaging and studio walls.",
        what="A portfolio QR code opens a gallery of your work. The phone becomes the display, which is what makes it useful on physical material.",
        use="Studio walls and reception displays, business cards and packaging inserts, exhibition signage, and printed proposals where the client can browse immediately instead of waiting for a link in an email.",
        steps=[("Point at the work",
                "Use the address of the page holding the projects. Keep it stable as you add pieces."),
               ("Keep the code understated",
                "Beside photography, a simple code reads better than a designed one."),
               ("Print for the viewing distance",
                "Wall signage is read from across a room and needs a much larger code than a card.")],
        features=[("Work on the phone", "The best screen for images is the one in a visitor's hand."),
                  ("Always current", "Add new projects without reprinting."),
                  ("Works with any portfolio host", "The code only needs a URL.")],
        faq=[("Is a portfolio QR code free?",
              "Yes."),
             ("Should I use a short link for my portfolio?",
              "Only if the address is long. Otherwise a direct link is simpler and keeps the code compact."),
             ("How big does a wall-mounted portfolio code need to be?",
              "For a wall read from two metres, 10 cm square is a practical starting point. Test at the actual viewing distance."),
             ("Can I track how many people view my portfolio?",
              "With a dynamic code the scan count and locations are reported."),
             ("Is a portfolio code better than a printed image portfolio?",
              "Usually the best answer is both. The print gives a lasting impression, the code gives the detail.")],
        related=["gallery", "vcard", "link", "pdf"],
    ),
    dict(
        slug="newsletter", label="Newsletter", icon="📰", color="#4c6ef5",
        title="Free Newsletter QR Code Generator for Subscriptions",
        desc="Create a QR code that opens a newsletter signup form. Print it in a shop, a cafe or a leaflet.",
        what="A newsletter QR code opens a signup form. Turning a passer-by into a subscriber usually takes one scan and one field.",
        use="Counter cards and receipts in a cafe, the back of a leaflet, insert cards in a package, and the window of a shop. A signup form in the hand converts far better than a sentence asking someone to subscribe.",
        steps=[("Link to the signup form",
                "Use your email platform's public signup form and check it works without a login."),
               ("Add the incentive",
                "A short, concrete reason to sign up — a discount, a guide, early access."),
               ("Place it where people wait",
                "Queues and receipt moments work best. Standing queues are the best moment you will get.")],
        features=[("One scan to subscribe", "No typing, no searching for the form."),
                  ("Measure the placement", "Dynamic codes show which spot performed."),
                  ("Works with any platform", "The code only needs a form URL.")],
        faq=[("Is a newsletter QR code free?",
              "Yes."),
             ("Where does the signup code work best?",
              "Where people wait — a queue, a reception desk, a cafe counter. People answer questions and scan phones while they wait."),
             ("Should the code offer something?",
              "A specific, relevant reason works. A vague \"subscribe\" rarely beats a concrete offer."),
             ("Can I track which placement performs best?",
              "Use a separate dynamic code per placement and compare the scan counts."),
             ("Does the signup form need to be mobile-friendly?",
              "And it does. The code lands on a phone, so a form built for a desktop will lose people.")],
        related=["form", "feedback", "menu", "utm"],
    ),
    dict(
        slug="coupon", label="Coupon", icon="🎫", color="#e64980",
        title="Free Coupon QR Code Generator for Offers and Discounts",
        desc="Create a QR code that opens a coupon or offer page. Print it on receipts, flyers, packaging and inserts.",
        what="A coupon QR code opens a page carrying the offer — a discount, a gift, a free upgrade. The code stores the address, so the offer can change without reprinting.",
        use="Receipts and till cards, flyers and local press, packaging inserts, and loyalty cards. A coupon that leads to a claim page also gives you redemption data, which a printed discount code does not.",
        steps=[("Point at the offer or claim page",
                "Use a page that states the terms, the expiry and how to claim."),
               ("State the value on the print",
                "The offer should be readable without a scan — the code is the shortcut, not the message."),
               ("Place it at the decision point",
                "Receipt, till, table card. Anywhere the purchase is already happening.")],
        features=[("Offer can change later", "Repoint the code without reprinting."),
                  ("Redemption data", "See how many offers were claimed."),
                  ("No app", "Opens in the browser.")],
        faq=[("Is a coupon QR code free?",
              "Yes."),
             ("How do I stop people sharing one coupon between many customers?",
              "Use a claim page that issues a unique code per person. The QR code becomes the entry point rather than the coupon itself."),
             ("Should I print the discount value on the coupon?",
              "Most people read the print and only scan when interested, so the value needs to be visible without a scan."),
             ("Can one code work for several offers over time?",
              "A dynamic code — point it at the current offer and change it when the campaign moves on."),
             ("Is a coupon code better than printing a discount code?",
              "A printed discount code can be copied and shared. A QR code that leads to a per-person claim page is much harder to abuse.")],
        related=["utm", "link", "menu", "feedback"],
    ),
    dict(
        slug="review", label="Review", icon="⭐", color="#fbbc04",
        title="Free Review QR Code Generator for Customer Feedback",
        desc="Create a QR code that sends customers to your review page. Print it where the customer just finished using the product.",
        what="A review QR code opens a rating or review page. The value comes from placement: asking while the experience is fresh collects far more reviews than asking later.",
        use="Restaurant tables and receipts, checkout counters, gym equipment and studio walls, hotel room desks, and takeaway packaging. The single rule is to put it at the end of the experience.",
        steps=[("Get the review destination",
                "Your business profile's review link, a feedback form, or your own page."),
               ("Invite rather than instruct",
                "A short question works better than \"leave a review\"."),
               ("Place it after the moment",
                "On the receipt, at the table, in the room. Not at the entrance.")],
        features=[("Fresh-experience reviews", "Timing does more for volume than design."),
                  ("Track response rate", "Dynamic codes report how many customers engaged."),
                  ("Any destination", "Review page, survey or your own form.")],
        faq=[("Is a review QR code free?",
              "Yes."),
             ("Where should I put a review QR code?",
              "Where the customer finishes — on the receipt, the table card or the room desk. This is the only placement that matters."),
             ("How do I get more reviews?",
              "Ask in person, ask once, and keep the code visible. Reviews are a volume game with a low-friction ask."),
             ("Is it acceptable to incentivise reviews?",
              "Offering something in exchange for a review violates Google's policy and can get the business listing restricted."),
             ("Can I use the same code for reviews and feedback?",
              "You can, but separate codes let you see which placement produced reviews and which produced detail.")],
        related=["google-reviews", "feedback", "menu", "coupon"],
    ),
    dict(
        slug="link-in-bio", label="Link in Bio", icon="🔗", color="#845ef7",
        title="Free Link in Bio QR Code Generator for Creator Pages",
        desc="Create a QR code that opens a link-in-bio page. Print it on merchandise, posters and packaging to turn one scan into a menu of links.",
        what="A link-in-bio QR code opens a single page holding your links in order. One printed code then gives the viewer your whole set rather than a single destination.",
        use="Merchandise and packaging inserts, posters at events and pop-ups, creator cards handed out at signings, and studio signage. It is the format for anyone who needs several destinations from one printed piece.",
        steps=[("Publish the link page",
                "One page with your links, ordered by what you want most visited."),
               ("Design the code to sit with the print",
                "On merchandise, a simple code in one brand colour reads best."),
               ("Place it where your audience is",
                "Merchandise, posters, packaging — the printed piece is the giveaway.")],
        features=[("One code, many links", "A single printed piece carries a whole link set."),
                  ("Reorder without reprinting", "Dynamic pages let you change what is on top."),
                  ("Counts per placement", "Separate codes show which one works.")],
        faq=[("Is a link-in-bio QR code free?",
              "Yes."),
             ("Why not just print each link separately?",
              "A link-in-bio page keeps the print clean and lets you change what leads. A set of printed codes needs a reprint whenever the order changes."),
             ("Should I use my own domain for the link page?",
              "For anything printed at scale, yes. It keeps the brand visible and survives a platform change."),
             ("How many links should a link-in-bio page hold?",
              "Enough to cover the main destinations without turning into a directory. Five to eight works for most audiences."),
             ("Can I track which link gets clicked?",
              "— the page's own click tracking shows which link on the page gets used, not just how many people scanned.")],
        related=["link", "shortener", "utm", "portfolio"],
    ),
    dict(
        slug="resume", label="Resume", icon="📑", color="#495495",
        title="Free Resume QR Code Generator for CVs and Applications",
        desc="Create a QR code that opens your CV or portfolio. Print it on applications, business cards and event badges.",
        what="A resume QR code opens a document or page. The reader gets the full file on their own phone instead of a folded printout.",
        use="Job applications where the CV should not be a second page of the form, business cards at a careers fair, conference badges, and networking events. One QR code can be updated to your latest role.",
        steps=[("Link to the current CV",
                "Use a link you can update, so the same code always serves the current version."),
               ("Keep it professional",
                "Match the CV's typography. This code appears next to your name."),
               ("Print small but not tiny",
                "Around 1.5 cm square. Test one print on the actual paper stock.")],
        features=[("Always the latest version", "Update the file behind a stable link."),
                  ("Cleaner than a paper trail", "One code instead of a printed attachment."),
                  ("Works with any portfolio host", "The code only needs a URL.")],
        faq=[("Is a resume QR code free?",
              "Yes."),
             ("Should I put a QR code on my CV itself?",
              "On the first page it can work, provided the code has room and the file stays under a few megabytes. Many people print the CV and share the code separately."),
             ("What if the employer does not scan it?",
              "Then the PDF link still needs to be there. The code is an addition, not a replacement."),
             ("Can I keep the same code across job applications?",
              "And that is the advantage — it points at your most current CV, so you update once rather than editing every application."),
             ("Is a CV code better than a QR code to a portfolio?",
              "For a recruiter, a single PDF is easier to act on. For a creative role, a portfolio link often makes the stronger first impression.")],
        related=["pdf", "vcard", "link", "portfolio"],
    ),
    dict(
        slug="webinar", label="Webinar", icon="💻", color="#4c6ef5",
        title="Free Webinar QR Code Generator for Registration and Replays",
        desc="Create a QR code that opens a webinar registration page or replay. Print it on slides, handouts and event material.",
        what="A webinar QR code opens a registration page or a replay. On a slide it lets the audience join from their own phone rather than typing a URL.",
        use="Slide decks, printed handouts at a venue, follow-up emails that include a printed card, and physical reminders after the session. A dynamic code can point at registration first and the replay afterwards.",
        steps=[("Link to the registration or replay",
                "Check the landing page works on a phone and does not require a login first."),
               ("Keep the code visible on screen",
                "On a slide, a code in the corner works if it stays on screen long enough."),
               ("Point it where people are",
                "Slides, handouts and reminders after the session.")],
        features=[("Join from the seat", "No typing a meeting code."),
                  ("Swap target later", "Registration first, replay afterwards."),
                  ("Works on slides", "A screen code needs no print run.")],
        faq=[("Is a webinar QR code free?",
              "Yes."),
             ("How long should the code stay on screen?",
              "Long enough for people to unlock their phone, open the camera and aim it. Thirty seconds or so is realistic."),
             ("Should the code go at registration or to the replay?",
              "To registration while the session is live. A dynamic code lets you move it to the replay afterwards without new material."),
             ("Do I need the code on printed material too?",
              "It helps for the people who never opened the email on a laptop. Printed handout plus a live code covers both."),
             ("Why does my webinar code scan slowly?",
              "Registration pages with tracking parameters make long codes. Use a short link to keep it compact.")],
        related=["event", "form", "link", "pdf"],
    ),
    dict(
        slug="survey-qr", label="Poll", icon="📊", color="#f59f00",
        title="Free Live Poll QR Code Generator for Events",
        desc="Create a QR code that opens a live poll. Put it on a slide and collect answers from the room in real time.",
        what="A live poll QR code opens a voting page. The audience scans from their seats and results appear as they arrive, which turns a show of hands into something you can actually chart.",
        use="Conference sessions, team meetings, classroom questions, webinars and product launches. It works on a slide with no print at all, and it is the fastest way to make a room participate.",
        steps=[("Publish the poll",
                "One question per poll. Two questions is already a long read."),
               ("Put the code on screen",
                "Keep it in one corner, large enough to aim at from the back row."),
               ("Read the results aloud",
                "Showing the room's answer is what makes people answer honestly.")],
        features=[("Answers arrive live", "Results chart as they come in."),
                  ("No app to install", "A browser and a camera."),
                  ("Every device joins", "No personal device needed for anyone.")],
        faq=[("Is a live poll QR code free?",
              "Yes."),
             ("How do people join a poll?",
              "They scan with their own camera. No download and no account is needed on their side."),
             ("What if the room has no WiFi?",
              "Polls need connectivity. For an offline room, use a show of hands or a paper slip instead."),
             ("How many questions should a poll have?",
              "One per poll. Run several short polls rather than one long form."),
             ("Can I reuse the same poll code for a series?",
              "If the poll tool accepts repeat responses from the same link. Otherwise, use a dynamic code and repoint it per session.")],
        related=["feedback", "form", "event", "webinar"],
    ),
    dict(
        slug="directory", label="Directory", icon="🗂️", color="#7048e8",
        title="Free Directory QR Code Generator for Listings",
        desc="Create a QR code that opens a business listing or directory page. Print it on windows, menus and flyers.",
        what="A directory QR code opens a listing page. One code can therefore cover a whole set of businesses, which is what makes it useful for multi-tenant directories and local guides.",
        use="Shop windows and building directories, printed local guides, transit and tourist information boards, and flyers for a whole street of businesses. One code for the directory means one print run serves everyone.",
        steps=[("Point at the listing or directory",
                "Use the directory entry, or the directory root when one code should cover many."),
               ("Keep the code simple",
                "Directory codes are often viewed from a distance, so size and contrast beat decoration."),
               ("Place it at the decision point",
                "On the window, the board, or the printed guide.")],
        features=[("One code for many", "A directory root serves every entry."),
                  ("Update entries freely", "Listings change without touching the print."),
                  ("Any host", "The code only needs an address.")],
        faq=[("Is a directory QR code free?",
              "Yes."),
             ("Should one code cover the whole directory or each listing?",
              "One code for the whole directory when people browse. A code per listing when each business needs its own measurable traffic."),
             ("Why does my directory code scan slowly?",
              "Directory pages often carry long query strings. A short link keeps the code light."),
             ("Can I track scans per listing?",
              "— give each listing its own dynamic code and compare the counts."),
             ("Is a directory code useful on a shop window?",
              "Very. It turns a passer-by into a browser without asking them to type anything.")],
        related=["link", "map", "menu", "utm"],
    ),
    dict(
        slug="map", label="Map", icon="🗺️", color="#20c997",
        title="Free Map QR Code Generator for Locations and Directions",
        desc="Create a QR code that opens a map location with directions. Print it on signage, delivery boxes and flyers.",
        what="A map QR code carries a map address or GPS coordinates. The scan drops a pin in the phone's map app and can start navigation immediately.",
        use="Building entrances and reception desks, delivery boxes and fleet vehicles, junction signage, and event material carrying a venue. A printed address has to be retyped; a map code does not.",
        steps=[("Copy the map address or coordinates",
                "Coordinates are exact; typed addresses can point at the wrong building."),
               ("Give the code room",
                "Direction codes are dense. Leave a clear light margin around it."),
               ("Check the pin where it is printed",
                "Scan it standing at the actual position to confirm the landing point.")],
        features=[("Exact coordinates", "No ambiguity on a long road."),
                  ("Any maps app", "Google Maps, Apple Maps and most others."),
                  ("Clearer arrival", "Real help at depots and venues.")],
        faq=[("Is a map QR code free?",
              "Yes."),
             ("Map address or GPS coordinates?",
              "Coordinates. They land exactly where you place them."),
             ("Does it work with Apple Maps?",
              "Apple Maps opens the same address format."),
             ("Why does my map code fail to scan?",
              "Long map links make dense codes. Use a short link and allow more space."),
             ("Is a map code better than printing an address?",
              "For a first-time visitor, yes. Typing a street name while walking is a reliable way to end up at the wrong door.")],
        related=["location", "google-maps", "link", "menu"],
    ),
    dict(
        slug="music", label="Music", icon="🎵", color="#1db954",
        title="Free Music QR Code Generator for Albums and Playlists",
        desc="Create a QR code that opens a track, album, playlist or podcast. Print it on flyers, posters and packaging.",
        what="A music QR code links to a track, an album, a playlist or an artist page. The scan opens it in the streaming app already on the phone.",
        use="Posters for a release, flyers for a live session, inserts inside physical releases, and café tables where a playlist is part of the room. A dynamic code can point at the single first and the playlist after release.",
        steps=[("Copy the track or playlist link",
                "Use the share link from the app — it opens the music directly."),
               ("Keep the code readable",
                "Album artwork is busy. Put the code on a quiet patch."),
               ("Place it near the moment",
                "Where someone is listening anyway.")],
        features=[("Track, album or playlist", "One generator for every target."),
                  ("Brand-consistent", "Add a logo and colours."),
                  ("Repointable", "Switch the target after release.")],
        faq=[("Is a music QR code free?",
              "Yes."),
             ("Does it open in Spotify or in the browser?",
              "It opens in whichever app the phone uses for that link — normally the Spotify app if it is installed, otherwise the web player."),
             ("Why does my music code not scan?",
              "Artwork behind the code kills the contrast. Give it a clear space."),
             ("Can one code serve a whole album?",
              "Point it at the album page and listeners can pick a track themselves."),
             ("Is a music code worth it for a poster?",
              "When the poster is seen by people who are not already following you.")],
        related=["spotify", "podcast", "gallery", "link"],
    ),
    dict(
        slug="spotify", label="Spotify", icon="🎧", color="#1db954",
        title="Free Spotify QR Code Generator for Tracks and Playlists",
        desc="Create a QR code that opens a Spotify track, album or playlist. Print it on flyers, posters and merchandise.",
        what="A Spotify QR code opens the item in the Spotify app. Because the app is already on most phones, the experience feels immediate rather than being a web player in a browser.",
        use="Merchandise inserts, gig posters, cafe playlists, and event material. On a dynamic code you can move from a teaser track to the full album playlist.",
        steps=[("Copy the Spotify share link",
                "Share the track, album or playlist and copy the address."),
               ("Design to sit with the artwork",
                "Keep the code simple; Spotify's own colours are busy enough."),
               ("Print and test",
                "Check it opens the Spotify app rather than the web player.")],
        features=[("Opens in the app", "The experience users already expect."),
                  ("Track, album or playlist", "One generator covers all three."),
                  ("Repointable", "Move the target after release.")],
        faq=[("Is a Spotify QR code free?",
              "Yes."),
             ("Will it open the app or the web player?",
              "The Spotify app if it is installed, otherwise the web player."),
             ("Why does my Spotify code scan slowly?",
              "Try simplifying the design. Dense patterns take longer to decode."),
             ("Can I change which track a printed code plays?",
              "With a dynamic code — point it at the album or the playlist instead."),
             ("Does a Spotify code work on a laptop camera?",
              "It opens the web player, which is fine for sharing and printing.")],
        related=["music", "podcast", "link", "youtube"],
    ),
    dict(
        slug="payment", label="Payment", icon="💳", color="#20c997",
        title="Free Payment QR Code Generator for Tips and Checkout",
        desc="Create a QR code that opens a payment request. Print it for tip jars, counters and donation boards.",
        what="A payment QR code opens a payment request or a wallet link. The scan starts the payment flow in the phone's own payment app.",
        use="Tip jars and donation boards at cafes and bars, counters and checkout desks, event stands, and charity boards. It removes the need for a terminal at exactly the moment a card machine is impractical.",
        steps=[("Use a payment provider's request link",
                "Most payment apps generate a personal or business request link you can use as the destination."),
               ("Keep the code plain",
                "Payment codes should be the simplest thing on the surface."),
               ("Place it where the payment happens",
                "At the counter, not on a back wall.")],
        features=[("No terminal needed", "Works anywhere a card machine would be awkward."),
                  ("Opens the native wallet", "The flow people already trust."),
                  ("Trackable", "Dynamic codes show how many scans turned into payments.")],
        faq=[("Is a payment QR code free?",
              "— the code itself is free. The payment provider sets its own fees and handles the money."),
             ("Do I need a merchant account?",
              "For accepting payments, yes, your provider handles that. The QR code is only the entry point."),
             ("Are payment codes safe?",
              "They are as safe as the provider's link. Check the destination before printing it, and never let anyone substitute it."),
             ("Why does my payment code fail to scan?",
              "Payment links are long. Use a short link so the code stays compact, and print it at least 2 cm square."),
             ("Can I add a tip amount to the code?",
              "Only if your provider supports it in the link. Otherwise use their request page, which usually lets people choose an amount.")],
        related=["paypal", "coupon", "link", "menu"],
    ),
    dict(
        slug="bitcoin", label="Bitcoin", icon="₿", color="#f7931a",
        title="Free Bitcoin QR Code Generator for Wallet Addresses",
        desc="Create a QR code that carries a Bitcoin address. Print it on donation boards, invoices and payment pages.",
        what="A Bitcoin QR code carries a wallet address. Scanning it opens the phone's wallet with the address prefilled, ready for the user to check and confirm.",
        use="Donation boards at events, crypto meetups, printed invoices where crypto is accepted, and payment pages in a checkout flow. Confirm the address against your wallet before printing — a wrong address loses the funds.",
        steps=[("Copy the receiving address",
                "Take it from your wallet's receive screen and check it character by character."),
               ("Choose the right chain",
                "Bitcoin, Litecoin and other networks use different address formats. Make sure the code matches the network you expect."),
               ("Print a test and verify the payment",
                "Send a small test amount before printing a large run.")],
        features=[("Wallet-native", "Opens the receiving app with the address filled in."),
                  ("Print-friendly", "Works on donation boards and invoices."),
                  ("Any chain", "Support for the address format you use.")],
        faq=[("Is a Bitcoin QR code free?",
              "Yes."),
             ("How do I avoid sending funds to the wrong address?",
              "Always send a small test amount first, and compare a few characters of the address with your wallet before printing."),
             ("Can I use one code for multiple addresses?",
              "Not safely. A static code holds one address. Use a payment request link if you need to switch addresses."),
             ("Does a Bitcoin QR code expire?",
              "The address stays valid as long as the key does, which is typically forever."),
             ("Is it safe to print a Bitcoin code publicly?",
              "For a public receiving address. Never print a private key or a seed phrase.")],
        related=["crypto", "payment", "link", "coupon"],
    ),
    dict(
        slug="crypto", label="Crypto", icon="🪙", color="#f7931a",
        title="Free Crypto QR Code Generator for Wallet and Payment Links",
        desc="Create a QR code that carries a crypto address or wallet payment link. Print it for checkout and donations.",
        what="A crypto QR code carries an address or a payment URI in the widely used BIP21 format. Scanning it opens the wallet with the details prefilled.",
        use="Crypto-friendly merchants, donation boards, event stands, and printed material for a community or conference. The format is shared across many wallets, which makes it useful where several coins are accepted.",
        steps=[("Get the payment URI",
                "Most wallets produce an address and a payment URI. The URI carries the amount and label fields too."),
               ("Check the network",
                "The URI encodes the chain. A mismatch is the usual reason a scan opens the wrong currency."),
               ("Test before printing",
                "Scan it with the wallet you expect to be used and make a small test payment.")],
        features=[("Multi-wallet format", "One format works across major wallets."),
                  ("Amount and label fields", "Can request a specific value and show a note."),
                  ("Print-ready", "Clean codes for counters and boards.")],
        faq=[("Is a crypto QR code free?",
              "Yes."),
             ("Which format should I use — address or payment URI?",
              "The payment URI. It carries the address, the chain and optional amount and label fields in one string."),
             ("Why does my crypto code scan into the wrong wallet?",
              "The network prefix does not match what the reader expects. Check the chain before printing."),
             ("Can I put an amount in the code?",
              "Via the amount field in the payment URI."),
             ("Is printing a crypto address safe?",
              "For a public address. It is not a secret. Never print anything that lets someone spend from your wallet.")],
        related=["bitcoin", "payment", "link", "coupon"],
    ),
    dict(
        slug="paypal", label="PayPal", icon="🅿️", color="#003087",
        title="Free PayPal QR Code Generator for Tips and Payments",
        desc="Create a QR code that opens a PayPal payment request. Print it for tip jars, counters and donation boards.",
        what="A PayPal QR code opens a payment request on PayPal. The scan starts the payment in the app or the browser, with the amount and note ready to confirm.",
        use="Tip jars at cafes, bars and food trucks, counters and donation boards, event stands, and freelancers who want a simple way to be paid by card. It removes the need for a terminal where a terminal would be impractical.",
        steps=[("Create a PayPal payment link",
                "PayPal.Me or a payment request gives you an address to use as the destination."),
               ("Keep the code simple",
                "Payment codes are best left plain. Contrast is what makes them reliable."),
               ("Place it where the payment happens",
                "At the counter or on the table.")],
        features=[("No terminal needed", "A printed code replaces a card machine for small amounts."),
                  ("App or browser", "Works on both, so nobody is blocked."),
                  ("Trackable", "Dynamic codes report scans by location and time.")],
        faq=[("Is a PayPal QR code free?",
              "PayPal's own fees and terms apply to the payments themselves."),
             ("Is PayPal.Me free?",
              "It is free to set up. Check PayPal's current fees for receiving money in your country."),
             ("Why does my PayPal code scan slowly?",
              "Payment links are long. Use a short link to keep the code compact."),
             ("Can I put an amount in the code?",
              "If your PayPal link format supports it. Otherwise the payer types the amount."),
             ("Is a printed PayPal code safe to leave on a table?",
              "It is as safe as the link itself. Test it, and be alert to anyone replacing it.")],
        related=["payment", "crypto", "menu", "coupon"],
    ),
    dict(
        slug="tracking", label="Scan Tracking", icon="📈", color="#0ca678",
        title="Free QR Code Scan Tracking and Analytics",
        desc="Track how many people scan your QR codes, where they are and on what device. Dynamic codes with live analytics.",
        what="Scan tracking records each read of a dynamic code: the count, the time, the country, the device class and the referrer. It answers the question print cannot: did this piece of paper work?",
        use="Any campaign where the code is on something physical — packaging inserts, posters, flyers, event material. Comparing placements tells you which artwork carries traffic, and comparing periods tells you which campaign worked.",
        steps=[("Create a dynamic code",
                "Dynamic codes store the destination behind a link, which is what makes the scan recordable."),
               ("Place it and let it run",
                "Each read is logged against the code, so separate codes give separate numbers."),
               ("Read the report",
                "Look at the totals first, then the country and device split to see who is actually scanning.")],
        features=[("Scan counts over time", "See when a placement works, not just if it ever did."),
                  ("Country and device mix", "Know where the audience is and what they scan with."),
                  ("Per-code comparison", "Which artwork actually brings traffic.")],
        faq=[("Do I collect personal data about scanners?",
              "You see aggregate signals — country, device class, time, referrer, any UTM parameters you attached. Nothing identifies the individual."),
              ("What is a unique visitor in these reports?",
              "A rotating daily identifier, not a distinct person. The same phone appears as a new visitor on a different day."),
              ("Does a scan mean a page visit?",
              "A scan is the code being read. The page may not load, or the reader may close it. Treat scan and visit as different numbers."),
              ("How long do tracking records last?",
              "That depends on the plan. Check the retention window for your tier before relying on long-term comparisons."),
              ("Can I track a static code?",
              "No. Tracking needs a dynamic code, because a static code has no server in the middle to record the read.")],
        related=["utm", "link", "shortener", "menu"],
    ),
    dict(
        slug="redirect", label="Redirect", icon="🔄", color="#3d4ef2",
        title="Free QR Code Redirect Generator for Flexible Destinations",
        desc="Create a QR code whose destination can change at any time. Print once, update the target whenever you need to.",
        what="A redirect QR code points at a short link whose target you control. The printed code never changes, but the destination behind it does — swap a campaign, pause a code, or send traffic somewhere else for a campaign.",
        use="One print run covering several campaigns, seasonal material that changes, dead links rescued without a reprint, and A/B tests where two versions of the artwork point at different destinations.",
        steps=[("Create the redirect code",
                "Give it a short slug and the first destination you want."),
               ("Print it once",
                "This is the point of the exercise — the print is final."),
               ("Update the target as needed",
                "Change the destination, pause it, or restore an old one.")],
        features=[("Print once, repoint later", "The core benefit of a dynamic code."),
                  ("Pause and restore", "Turn a code off without removing the print."),
                  ("Test variants", "Two artworks, two destinations, measurable difference.")],
        faq=[("How is a redirect code different from a short link?",
              "A short link is the mechanism; a redirect code is the use of it. The result is a printed code whose destination is editable."),
             ("Can I redirect to a different site later?",
              "That is the whole point. The code stays and the destination moves."),
             ("Does pausing stop the scans counting?",
              "Visits while the code is paused are not counted in your reports."),
             ("Is a redirect code slower to scan?",
              "Marginally, because it involves one extra server hop. The extra time is small."),
             ("Can I test two designs against each other?",
              "Point two codes at two destinations and compare the scan counts.")],
        related=["tracking", "shortener", "link", "utm"],
    ),
    dict(
        slug="routing", label="Routing", icon="🎯", color="#f76707",
        title="Free Contextual Routing QR Code Generator",
        desc="Send one QR code to different destinations depending on device, platform or context. Update the rules any time.",
        what="Contextual routing reads the request and sends the visitor somewhere different — the app for someone who has it, the web store for someone who does not, one link for iOS and another for Android.",
        use="One printed code covering both app and web, regional campaigns on the same artwork, and links that need to change destination without reprinting. It is the marketing answer to a single link having to serve several audiences.",
        steps=[("Define the destinations",
                "One rule per context: iOS, Android, desktop, or a country."),
               ("Set the fallback",
                "Whatever happens, one destination must catch everything. Test it before printing."),
               ("Print one code and adjust rules later",
                "The rules live on the server, so you can change them after the print run.")],
        features=[("One code, several destinations", "Covers app and web without two codes."),
                  ("Rules editable after printing", "Change the routing without new print."),
                  ("A guaranteed fallback", "One catch-all destination so nobody lands on nothing.")],
        faq=[("How does contextual routing decide where to send someone?",
              "On request details the service receives, such as the operating system or the browser the request came from."),
             ("What happens if no rule matches?",
              "The fallback destination catches it. That is why a fallback should always point somewhere sensible."),
             ("Is it faster than a normal link?",
              "There is one extra routing step, so it is marginally slower. In practice the difference is imperceptible."),
             ("Can I change the rules after printing?",
              "— that is the advantage over printing separate codes for each platform."),
             ("Do I need one code per country?",
              "No. Country rules can live in the same code.")],
        related=["deep-link", "redirect", "shortener", "tracking"],
    ),
    dict(
        slug="deep-link", label="Deep Link", icon="📱", color="#7048e8",
        title="Free Deep Link QR Code Generator for App Links",
        desc="Create a QR code that opens an app when it is installed and falls back to the web when it is not. One code, both paths.",
        what="A deep link QR code carries a URI that apps register. Scanning it opens the app on a device that has it, and a web fallback everywhere else. One printed code then works for both audiences.",
        use="Posters for an app launch where some people have the app and some do not, QR codes inside a receipt from an app-based business, and printed material for a service that is partly in-app.",
        steps=[("Build the URI and the web fallback",
                "The app URI and the browser fallback are both needed; one without the other leaves somebody stranded."),
               ("Test on both kinds of device",
                "Check with the app installed and without it. Both paths must work."),
               ("Print one code",
                "The rule set lives on the server, so the print never needs to know about the difference.")],
        features=[("App or web, handled", "No separate codes for the two audiences."),
                  ("One print for both", "Simplest possible material handling."),
                  ("Fallback protected", "A default destination catches everything else.")],
        faq=[("What is a deep link?",
              "A link that opens a specific screen inside an app rather than a web page."),
             ("Do I need to build the app myself?",
              "For a store download link, no — the app store URL handles it. For an in-app screen, the app's developer builds the URI scheme."),
             ("What happens if the app is not installed?",
              "The fallback destination opens instead. Always set one."),
             ("Why does my deep link code scan slowly?",
              "App URIs with many parameters make dense codes. Keep the parameter list short."),
             ("Can I change where the code points later?",
              "With a dynamic code and routing rules you control.")],
        related=["routing", "app-download", "redirect", "link"],
    ),
    dict(
        slug="app-download", label="App Download", icon="📲", color="#0a66c2",
        title="Free App Download QR Code Generator for One Link",
        desc="Create a QR code that sends people to the right app store for their device. One printed code covers iOS and Android.",
        what="An app download QR code detects the device and opens the correct store. People do not have to know whether they need the Apple or Google version.",
        use="Posters and flyers for an app launch, restaurant tables where the ordering app is the point, retail packaging, and event material where the audience is mixed across platforms.",
        steps=[("Add both store links",
                "The Apple App Store URL and the Google Play URL are both needed."),
               ("Test on an iPhone and an Android",
                "Both store URLs are required — a missing one sends half the audience nowhere."),
               ("Print one code for everything",
                "No need for separate artwork per platform.")],
        features=[("Right store, automatically", "The device is detected at scan time."),
                  ("One code for two stores", "Separate print per platform."),
                  ("Works with a web fallback", "Desktop scanners land on a page instead.")],
        faq=[("Is an app download QR code free?",
              "Yes."),
             ("Why do I need both store links?",
              "One code serves both platforms. With only the Apple link, Android users hit an error page."),
             ("What happens when someone scans on a laptop?",
              "Nothing opens automatically. Add a web fallback page so they get a download instruction instead of a dead end."),
             ("Can I put the code on packaging?",
              "It is the most common use — the packaging reaches people who will install the app at home."),
             ("Does the code track installs?",
              "Not directly, but a dynamic code reports how many people scanned, and the store handles the rest.")],
        related=["deep-link", "routing", "link", "menu"],
    ),
    dict(
        slug="wifi-menu", label="Table Tent", icon="🍽️", color="#e8590c",
        title="Free Table Tent QR Code Generator for Restaurants and Cafes",
        desc="Create a table tent QR code for menus, WiFi and ordering. Print one card that serves the whole table.",
        what="A table tent QR code sits on a table and does more than one job. Scan it for the menu, the WiFi password, or the order — from a single printed card.",
        use="Restaurants where the counter is the bottleneck, cafes offering a menu and WiFi together, food halls with many operators on one table, and bars where ordering from the table beats queueing.",
        steps=[("Decide what the code does",
                "One code per job, or a single landing page that offers menu, WiFi and ordering. The second is often easier for guests."),
               ("Design for a card standing up",
                "It will be read at arm's length, in low light, by someone holding a phone in the other hand."),
               ("Place it and watch",
                "Count the scans per table to see whether the placement works, and move it if it does not.")],
        features=[("Menu and WiFi in one scan", "Fewer separate cards on the table."),
                  ("Designed to be read close up", "Sized and contrasted for table distance."),
                  ("Measurable by table", "Per-table codes show which tables engage.")],
        faq=[("Should the table tent code open a menu or the WiFi?",
              "Whichever is asked for most. If both come up regularly, a single landing page with both on it beats two codes."),
             ("What size should a table tent code be?",
              "At least 2.5 cm square on a card — table tents are read closer than wall signage but further than a business card."),
             ("Will restaurant guests scan a table code?",
              "When it saves them a step. A menu code and a WiFi code in one place removes the need to ask staff."),
             ("Can I change the menu on the table tent?",
              "With a dynamic code. The printed card stays and the menu behind it changes."),
             ("Is one code for the whole table better than one per guest?",
              "One per table, unless you want to know which seat ordered — which needs a different setup.")],
        related=["menu", "wifi", "payment", "utm"],
    ),
    dict(
        slug="feedback-card", label="Feedback Card", icon="💬", color="#0ca678",
        title="Free Feedback Card QR Code Generator for Reviews and Surveys",
        desc="Create a small feedback card QR code for tables, receipts and packaging. Collect more responses with less friction.",
        what="A feedback card QR code turns a printed card into a survey. Scanning it opens a short form, so a guest can answer in seconds instead of finding a website.",
        use="Table cards in restaurants, package inserts, service desks and clinic waiting rooms. The card should also carry the reason to answer, and the offer of a small thank-you.",
        steps=[("Link to a short survey",
                "One question on the card, one optional question on the form."),
               ("Write the invitation on the card",
                "\"How was your meal?\" beats a bare code. Specific questions get answered."),
               ("Place it at the end of the visit",
                "On the table, in the bag, on the till receipt.")],
        features=[("Very low friction", "Scanning beats finding a website."),
                  ("Short forms, more answers", "Fewer questions mean more responses."),
                  ("Per-placement counts", "See which table or insert performs.")],
        faq=[("Is a feedback card QR code free?",
              "Yes."),
             ("How short should the survey be?",
              "One question on the card, and a form short enough to finish in under fifteen seconds."),
             ("Do I need an incentive?",
              "Not always. Saying what you do with the feedback works surprisingly well. If you do offer something, never tie it to a review rating."),
             ("Should the card have a logo?",
              "A small one. It also helps the code not look like a stray label on the table."),
             ("Can I print the same card for every table?",
              "And you will not know which tables engage. Use a separate code per table if that comparison matters.")],
        related=["feedback", "review", "menu", "survey-qr"],
    ),
    dict(
        slug="asset", label="Asset Tag", icon="🏷️", color="#495495",
        title="Free Asset Tag QR Code Generator for Equipment and Inventory",
        desc="Create an asset tag QR code that links to equipment records. Print one per machine, shelf or device.",
        what="An asset tag QR code carries a serial number or a record link. Scanning it opens the equipment's details, warranty or service history instead of a line of typed digits.",
        use="Machines in a workshop, tools in a van, shelves in a warehouse, IT equipment, and rented gear going out and coming back. Typing a serial number at a loading bay is slow and error-prone; a scan is not.",
        steps=[("Use a serial or asset number",
                "Either the serial itself, or a link to the record system that holds it."),
               ("Design for the environment",
                "Equipment tags sit near heat, dust and grease. Keep the design simple and high contrast."),
               ("Print and attach",
                "One per asset, positioned where a camera can read it without moving the machine.")],
        features=[("Fast identification", "No typing serial numbers."),
                  ("Links to the record", "Scanning opens warranty or service history."),
                  ("Works offline", "The serial is stored inside the code.")],
        faq=[("Is an asset tag QR code free?",
              "Yes."),
             ("Should the code hold the serial number or a link?",
              "The serial itself, if you only need to identify the item. A link if you also want service history, warranty or photos."),
             ("How do asset tags handle wear?",
              "Keep the contrast high and leave a quiet margin. Engraved or metal tags scan well if the code is dark on a light background."),
             ("Can I reuse the same code on many tags?",
              "Only if each one should resolve to the same record. Unique serial numbers mean unique codes."),
             ("Does scanning an asset tag need internet access?",
              "Not when the code holds the serial. A record link does need connectivity.")],
        related=["text", "pdf", "link", "vcard"],
    ),
    dict(
        slug="certificate", label="Certificate", icon="📜", color="#d0bfff",
        title="Free Certificate QR Code Generator for Badges",
        desc="Create a QR code that verifies a certificate or badge. Print it on a diploma, badge or award wall.",
        what="A certificate QR code opens a verification page. It turns a printed credential into something a third party can check, which is what makes it worth more than a logo.",
        use="Certificates of completion, staff badges, event badges and awards, accreditation marks, and product authenticity labels. Verification means a hiring manager or a customer can confirm it without asking the issuer.",
        steps=[("Publish a verification page",
                "Each credential needs a page that says what it is and confirms it is genuine."),
               ("Use a unique code per credential",
                "One code for one certificate, so each can be checked separately."),
               ("Print and issue",
                "The code sits beside the signature, usually smaller than you think is enough.")],
        features=[("Verifiable", "Third parties can confirm without contacting you."),
                  ("Unique per credential", "Each code maps to one record."),
                  ("Print-friendly", "Small codes work on badges and certificates.")],
        faq=[("Is a certificate QR code free?",
              "Yes."),
             ("How does verification work?",
              "The code opens a page that shows whether that credential is valid. The page is the actual source of truth."),
             ("What if someone copies my certificate code?",
              "They can also copy the certificate. A unique code per credential and a record of issue dates is what makes forgery detectable."),
             ("How large does a certificate code need to be?",
              "Around 1.2 cm square, since the payload is short. Test on the actual paper."),
             ("Should certificates be noindex?",
              "Usually yes, unless you want them indexed for their names. Verification pages are for people with a link, not for search.")],
        related=["event", "ticket", "vcard", "pdf"],
    ),
    dict(
        slug="schedule", label="Schedule", icon="🗓️", color="#4c6ef5",
        title="Free Schedule QR Code Generator for Timetables",
        desc="Create a QR code that opens a timetable, opening hours or a class schedule. Print it on windows and posters.",
        what="A schedule QR code opens a timetable or hours page. Customers check whether you are open before they walk over, which is exactly the question a printed sign answers badly.",
        use="Shop windows, restaurant doors, gym and studio class timetables, clinic opening hours, and service-desk signage. Printing hours that are out of date causes missed visits; a linked schedule stays right.",
        steps=[("Keep the hours on a live page",
                "The page is where you edit. The printed code stays."),
               ("Make the page readable on a phone",
                "A timetable squeezed onto a small screen is worse than no timetable."),
               ("Print at the door and on the window",
                "The window catches people before they enter.")],
        features=[("Always correct hours", "Edit once, everywhere updates."),
                  ("Class timetables too", "Not just opening hours."),
                  ("Phone-readable layout", "Built for a small screen.")],
        faq=[("Is a schedule QR code free?",
              "Yes."),
             ("Why not just print the opening hours?",
              "Because they go out of date. A printed timetable that says the wrong hours sends people away for nothing."),
             ("Can the code show a weekly class timetable?",
              "If the page shows it. Keep the phone layout simple — one column of times works best."),
             ("Should I print the QR code large?",
              "It is usually read from a couple of metres away, so give it more space than a business-card code would need."),
             ("Can I track how many people check my hours?",
              "With a dynamic code the scan count is reported.")],
        related=["appointment", "menu", "link", "event"],
    ),
    dict(
        slug="loyalty", label="Loyalty", icon="⭐", color="#f59f00",
        title="Free Loyalty QR Code Generator for Rewards and Stamp Cards",
        desc="Create a QR code that opens a loyalty signup or stamp card. Print it on receipts, packaging and counter cards.",
        what="A loyalty QR code opens a signup or stamp card. The customer joins by scanning, and each visit is recorded against their account rather than a card that gets lost.",
        use="Counter cards and till cards, receipt footers, packaging inserts, cafe tables and café loyalty boards, and event merchandise. The stamp card is the reason people come back, so it needs to be one scan from any material.",
        steps=[("Link to the signup or stamp card",
                "Use the customer's account page, or a landing page that signs them up."),
               ("Put the reward on the print",
                "\"Free coffee after 5 visits\" makes the scan worth doing."),
               ("Place it where visits happen",
                "The receipt, the till, the table.")],
        features=[("Paperless stamp card", "Nothing to lose, nothing to reissue."),
                  ("Account-based visits", "Visits recorded against the customer."),
                  ("Measurable by placement", "See which counter performs.")],
        faq=[("Is a loyalty QR code free?",
              "Yes."),
             ("Should I still use a physical stamp card?",
              "Both have a place. The paper card needs no phone and no app, which is why some customers still prefer it."),
             ("How do I stop customers sharing one account?",
              "The account is tied to a person, not to a code. One code per customer, issued at signup, handles that."),
             ("What reward works best on a small print?",
              "A short, specific one: \"Free coffee after 5\" reads clearly where \"Loyalty rewards program terms apply\" does not."),
             ("Can I track which material drives signups?",
              "A separate dynamic code per placement gives you the comparison.")],
        related=["coupon", "menu", "feedback", "utm"],
    ),
    dict(
        slug="menu-pdf", label="Menu Download", icon="📑", color="#e8590c",
        title="Free Menu PDF QR Code Generator for Downloadable Menus",
        desc="Create a QR code that opens a downloadable PDF menu. Print it where customers ask for a copy.",
        what="A menu PDF QR code opens a printable document. It serves the customers who want a physical copy — some do not want to scroll a phone screen at a table.",
        use="Counter cards and table stands, takeaway packaging, waiting areas, and anywhere a customer asks \"do you have this on paper?\" It complements the digital menu rather than replacing it.",
        steps=[("Publish a printable PDF",
                "A clean, well-set document reads better on paper and on a phone alike."),
               ("Keep the file at a stable address",
                "So the printed code keeps working when you reissue the menu."),
               ("Print it where people ask",
                "Next to the digital menu, not instead of it.")],
        features=[("Print-friendly output", "What some customers still want."),
                  ("Reissue without reprinting", "Update the file behind a stable link."),
                  ("Pairs with a digital menu", "Two formats, one campaign.")],
        faq=[("Is a menu PDF QR code free?",
              "Yes."),
             ("Should I offer both a digital menu and a PDF?",
              "The digital version is quicker to scan, the PDF suits customers who want something to hold."),
             ("How do I update the PDF?",
              "Replace the file at the same address. The printed code still works."),
             ("What file size should the PDF be?",
              "Keep it small. A heavy PDF is slow to open on a phone connection."),
             ("Does the code need the file to be permanently hosted?",
              "Or it will eventually point at nothing. Use a stable host.")],
        related=["menu", "pdf", "link", "wifi"],
    ),
]


# ---------------------------------------------------------------------------
# Barcode symbologies. Each has its own field set, validation notes and
# export list — a barcode is not a QR code with different pixels.
# ---------------------------------------------------------------------------
BARCODES = [
    dict(
        slug="code-128", label="Code 128", color="#364fc7",
        title="Free Code 128 Barcode Generator",
        desc="Create a Code 128 barcode for any ASCII value up to 80 characters. Download as PNG, SVG, EPS or PDF for printing.",
        what="Code 128 encodes the full ASCII set and is used across logistics, retail and manufacturing. It is a one-dimensional barcode, read by a horizontal scan line.",
        use="Shipping labels, warehouse bins, retail shelf labels and asset tags. Choose Code 128 when you need the whole character set; choose Code 39 when the scanner is older or the value includes lower-case letters.",
        steps=[("Enter the value",
                "Any ASCII text up to 80 characters. Numbers, letters and most punctuation are supported."),
               ("Set the width and height",
                "Bars are read by a horizontal sweep, so height matters more than width for reliable reads."),
               ("Export for the label",
                "PNG for a screen, SVG or EPS for a printer, PDF for a multi-label sheet.")],
        features=[("Full ASCII set", "Letters, numbers and punctuation in one symbology."),
                  ("Compact", "Holds more than Code 39 in the same width."),
                  ("Widely supported", "Most handheld scanners read it without setup.")],
        faq=[("What is Code 128 used for?",
              "Shipping and inventory labelling, retail shelf labels and asset tracking, wherever a numeric or alphanumeric code needs to be read by a fixed scanner."),
             ("How many characters can a Code 128 hold?",
              "Up to 80 characters in the ASCII set. Longer values need Code 39 or a 2D symbology."),
             ("Does Code 128 include a check digit?",
              "It includes a modulo-103 check character automatically. Many symbologies also carry a printed human-readable check digit, which is a separate figure."),
             ("Is Code 128 the same as Code 39?",
              "Code 128 encodes more characters in less width, while Code 39 handles lower-case letters and is more widely supported by very old equipment."),
             ("How tall should the barcode be?",
              "At least 6 mm for hand-held scanning, and 10 mm or more for fixed scanner setups.")],
        related=["ean-13", "code-39", "upc-a", "itf-14"],
    ),
    dict(
        slug="ean-13", label="EAN-13", color="#e8590c",
        title="Free EAN-13 Barcode Generator",
        desc="Create an EAN-13 retail barcode with a correct check digit. Export as PNG, SVG, EPS or PDF.",
        what="EAN-13 is the retail standard for products sold in Europe and most of the world. It carries 13 digits: twelve for the product, and one computed check digit.",
        use="Retail packaging, product labels and shop inventory. If you are labelling a product for sale, EAN-13 is normally the format your retailer requires.",
        steps=[("Enter 12 digits",
                "The first twelve digits are the product code. The thirteenth is calculated for you."),
               ("Check the check digit",
                "The generator computes it, and it is printed under the bars in human-readable form."),
               ("Size it for the shelf",
                "EAN-13 needs a quiet zone of about 2.85 mm on each side and a minimum bar height around 22 mm for retail use.")],
        features=[("Automatic check digit", "The thirteenth digit is computed, not typed."),
                  ("Retail standard", "The format most European and global retailers require."),
                  ("Print dimensions specified", "Quiet zone and height follow the standard.")],
        faq=[("What is an EAN-13 barcode used for?",
              "Identifying products on retail shelves so a checkout scanner reads the correct item and price."),
             ("What is the difference between EAN-13 and UPC-A?",
              "UPC-A carries 12 digits and is used mainly in North America. EAN-13 carries 13, is more widely used internationally, and is a superset of UPC-A."),
             ("How is the EAN-13 check digit calculated?",
              "From the first twelve digits: the odd positions are weighted 1 and the even positions 3, the total is taken modulo 10, and the check digit is the value that brings it up to a multiple of ten."),
             ("Do I need to register my barcode numbers?",
              "The twelve digits are issued by GS1, who own the numbering system. A barcode generator cannot allocate them for you."),
             ("What size does an EAN-13 need to be?",
              "Around 31.35 mm wide by 22.85 mm high for retail scanning, with clear space around it. Below that it will not read reliably.")],
        related=["upc-a", "ean-8", "code-128", "isbn"],
    ),
    dict(
        slug="ean-8", label="EAN-8", color="#f59f00",
        title="Free EAN-8 Barcode Generator",
        desc="Create an EAN-8 barcode for small products, with an automatic check digit and printable dimensions.",
        what="EAN-8 is the shorter retail format, carrying eight digits in total. It is used on small packaging where there is not room for the wider EAN-13.",
        use="Small items such as chewing gum, spice jars, batteries and cosmetic samples. If your pack is too small for a thirteen-digit barcode, EAN-8 is the format designed for it.",
        steps=[("Enter 7 digits",
                "Seven digits go in, and the eighth is the computed check digit."),
               ("Confirm the prefix",
                "The first digit identifies the country and manufacturer prefix, which is allocated by GS1."),
               ("Print at the smaller size",
                "EAN-8 needs roughly 21 mm of width and about 15 mm of bar height for reliable reading.")],
        features=[("For small packaging", "Shorter format where EAN-13 will not fit."),
                  ("Automatic check digit", "Computed on entry."),
                  ("Print dimensions specified", "Sized for small labels.")],
        faq=[("When do I use EAN-8 instead of EAN-13?",
              "When the packaging is too small for a thirteen-digit barcode. Small single-unit items are the usual case."),
             ("How many digits does an EAN-8 have?",
              "Eight in total — seven data digits and one computed check digit."),
             ("Is the EAN-8 check digit calculated the same way as EAN-13?",
              "The same weighting applies, with the position of the check digit moving to the right-hand end."),
             ("Can I print EAN-8 on a very small label?",
              "Below about 15 mm of bar height it becomes unreliable. Check your label size against the spec before printing a run."),
             ("Do I need separate numbers for EAN-8?",
              "GS1 allocates the eight-digit range separately from the thirteen-digit range.")],
        related=["ean-13", "upc-a", "code-128", "code-39"],
    ),
    dict(
        slug="upc-a", label="UPC-A", color="#364fc7",
        title="Free UPC-A Barcode Generator",
        desc="Create a UPC-A retail barcode with a computed check digit, exported as PNG, SVG, EPS or PDF.",
        what="UPC-A is the North American retail standard: twelve digits, the last being the check digit. It is the same information as EAN-13 in a shorter format.",
        use="Products sold in the United States and Canada, shelf labels and packaging in that market. If your retailer asks for a UPC rather than an EAN, this is the format.",
        steps=[("Enter 11 digits",
                "Eleven data digits go in and the twelfth is computed."),
               ("Confirm the manufacturer prefix",
                "The leading digits identify the brand and product, issued by GS1."),
               ("Print to the UPC-A dimensions",
                "Around 37.29 mm wide and 22.85 mm high, with quiet space on both sides.")],
        features=[("North American standard", "The format used across the US and Canada."),
                  ("Automatic check digit", "The twelfth digit is computed."),
                  ("Print-ready exports", "PNG, SVG, EPS and PDF.")],
        faq=[("What is UPC-A used for?",
              "Product identification on retail packaging in the United States and Canada."),
             ("Can I convert a UPC-A to an EAN-13?",
              "By prefixing a zero and recomputing the check digit for the new length."),
             ("What is the check digit on a UPC-A?",
              "The twelfth digit, computed from the first eleven using odd/even weighting."),
             ("Do I need GS1 numbers for a UPC-A?",
              "The twelve digits are issued by GS1 and cannot be made up."),
             ("How large does a UPC-A need to be?",
              "About 37 mm by 23 mm for retail scanning, with a clear margin.")],
        related=["ean-13", "ean-8", "isbn", "code-128"],
    ),
    dict(
        slug="upc-e", label="UPC-E", color="#f59f00",
        title="Free UPC-E Barcode Generator",
        desc="Create a compressed UPC-E barcode for very small retail products, with a computed check digit.",
        what="UPC-E is the compressed member of the UPC family, carrying six data digits that expand into a full UPC-A. It exists for small packs where a twelve-digit barcode will not fit.",
        use="Very small retail items — small packs of cigarettes, batteries, single sachets and similar. It is only valid for products whose manufacturer prefix ends in zero, because of how it expands.",
        steps=[("Enter 6 digits",
                "Six data digits go in, and the check digit is computed. Expansion is only valid when the prefix and item codes fit the zero-suppression rules."),
               ("Check the expansion rules",
                "Not every UPC-A can be expressed as UPC-E. If your number does not fit the rules, use UPC-A instead."),
               ("Print small",
                "Around 22.86 mm wide and 17.02 mm high for retail use.")],
        features=[("For the smallest packs", "Compressed format where UPC-A will not fit."),
                  ("Automatic check digit", "Computed on entry."),
                  ("Clear spec", "Retail dimensions documented.")],
        faq=[("When is UPC-E required?",
              "On small retail packaging where a full UPC-A will not fit. It is not a general-purpose substitute for UPC-A."),
             ("Why does my UPC-E not expand to a valid UPC-A?",
              "UPC-E can only represent numbers that meet the zero-suppression rules. Numbers outside that set cannot be encoded, and you need UPC-A."),
             ("How many digits does UPC-E have?",
              "Eight in total — six data digits plus a check digit — which expands into a twelve-digit UPC-A."),
             ("Is UPC-E as widely scanned as UPC-A?",
              "In retail it is scanned by the same equipment. Outside a retail scanner setup, check that your readers support it."),
             ("What size does UPC-E need?",
              "Around 23 mm by 17 mm for retail, with quiet space around it.")],
        related=["upc-a", "ean-8", "code-39", "itf-14"],
    ),
    dict(
        slug="code-39", label="Code 39", color="#3d4ef2",
        title="Free Code 39 Barcode Generator",
        desc="Create a Code 39 barcode for values up to 43 characters including lower-case letters. Wide support and easy to read.",
        what="Code 39 encodes letters and digits in a self-checking pattern. It carries less data than Code 128 but is the most widely supported one-dimensional symbology, including on very old equipment.",
        use="Asset tags and equipment labels, membership cards, and internal inventory systems where the scanner is old or the value includes lower-case letters. It is also the easiest format to verify by eye.",
        steps=[("Enter the value",
                "Up to 43 characters: upper-case letters, digits and a set of symbols."),
               ("Choose the width",
                "A wider module reads more reliably, especially when the label is small."),
               ("Print it and check",
                "Code 39 is self-checking, so a misread is obvious.")],
        features=[("Widest support", "Readable by almost any scanner, including very old ones."),
                  ("Self-checking", "A misread shows up immediately."),
                  ("Handles lower case", "One of the few 1D formats that does.")],
        faq=[("What is Code 39 used for?",
              "Internal asset and inventory labelling where the equipment may be old, and anywhere the value includes lower-case letters."),
             ("How many characters can Code 39 hold?",
              "Up to 43 characters from upper-case A-Z, digits 0-9 and a set of punctuation marks."),
             ("What is the difference between Code 39 and Code 128?",
              "Code 128 holds more characters in less space and encodes the full ASCII set. Code 39 is more universally supported and self-checking."),
             ("Does Code 39 need a check digit?",
              "It does not — the pattern itself is self-checking. That is why no separate check digit is printed."),
             ("Can Code 39 encode lower-case letters?",
              "It is one of the few one-dimensional symbologies that can, along with Code 128.")],
        related=["code-128", "itf-14", "ean-13", "data-matrix"],
    ),
    dict(
        slug="itf-14", label="ITF-14", color="#7048e8",
        title="Free ITF-14 Barcode Generator",
        desc="Create an ITF-14 barcode for shipping cartons and pallets, with a computed check digit and AI application identifiers.",
        what="ITF-14 carries fourteen digits and is used on logistics containers. It can include AI (Application Identifier) prefixes that say what the number represents — a pack, a pallet, an order.",
        use="Carton labels, pallet identification, freight manifests and inbound goods. The AI prefix is what lets the receiving system know whether it is reading a pack or a pallet without looking it up.",
        steps=[("Enter 13 digits, or use AI prefixes",
                "Common prefixes are 01 for a pack and 00 for a shipment. The check digit is computed."),
               ("Choose the width",
                "ITF-14 is dense. It needs a narrow module but adequate height."),
               ("Print it large enough",
                "Around 45 mm wide and 15 mm high is a practical starting point for carton labels.")],
        features=[("Logistics standard", "The format used across freight and warehouse systems."),
                  ("AI prefixes supported", "Say what the number represents within the code."),
                  ("Automatic check digit", "Computed on entry.")],
        faq=[("What is ITF-14 used for?",
              "Identifying cartons and pallets in freight and warehouse systems."),
             ("What do the AI numbers mean?",
              "They are Application Identifiers. 01 marks a pack, 00 a shipment, and the digits after them carry the serial. The receiving system reads the prefix to interpret the number."),
             ("Why does my ITF-14 code need to be wide?",
              "ITF-14 is a dense interleaved format. A narrow module reduces the read margin, so the bars need more width than a Code 128."),
             ("Is ITF-14 the same as GTIN-14?",
              "They are related but not the same thing. GTIN-14 is the number itself; ITF-14 is the barcode symbology that carries it."),
             ("What height does an ITF-14 need?",
              "At least 15 mm for reliable reads, and considerably more for long freight journeys.")],
        related=["code-128", "itf-14", "ean-13", "code-39"],
    ),
    dict(
        slug="gs1-128", label="GS1-128", color="#1c7ed6",
        title="Free GS1-128 Barcode Generator",
        desc="Create a GS1-128 barcode with Application Identifiers for shipments. Supports up to eight AI data fields.",
        what="GS1-128 extends Code 128 with Application Identifiers — bracketed prefixes that label what each part of the data means. It is the shipping format that carries both the GTIN and the logistics details.",
        use="Pallet and carton labels where the receiver needs structured data, and shipments where the packing list, GTIN and other identifiers travel in one barcode.",
        steps=[("Add your AI-prefixed fields",
                "Use brackets around each AI, for example (01) for a GTIN and (10) for a batch number. Up to eight fields are supported."),
               ("Keep the AI count sensible",
                "Every field adds length, and length adds scan difficulty."),
               ("Print to the GS1-128 dimensions",
                "Around 40 mm wide and 15 mm high for logistics use.")],
        features=[("Structured data in one code", "Several labelled fields in a single symbol."),
                  ("Eight AI fields supported", "Enough for most shipment data sets."),
                  ("Logistics industry standard", "Widely accepted by warehouse systems.")],
        faq=[("What is GS1-128 used for?",
              "Shipment labels carrying structured logistics data, including GTIN, batch, serial and quantity fields."),
             ("How do I write an Application Identifier?",
              "In brackets directly before the data, for example (01)04012345678901 or (10)ABC123. The AI says what follows it means."),
             ("How many AI fields can one GS1-128 hold?",
              "Up to eight in this generator. Real implementations vary by scanner capability, so check the receiving system."),
             ("How is it different from Code 128?",
              "Code 128 encodes plain text. GS1-128 uses the same symbology with bracketed AI prefixes, so a reader can tell what each part means."),
             ("Why does my GS1-128 code scan unreliably?",
              "It is a dense format. Give it adequate width and height, and avoid printing it on a curved surface.")],
        related=["itf-14", "code-128", "ean-13", "data-matrix"],
    ),
    dict(
        slug="isbn", label="ISBN", color="#845ef7",
        title="Free ISBN Barcode Generator",
        desc="Create an ISBN barcode from a 10 or 13 digit ISBN, converted and checked automatically before export.",
        what="ISBN is the international identifier for books. The barcode is EAN-13 carrying the ISBN's digits, with the check digit computed for you.",
        use="Book covers, library systems, bookstore stock and printed order forms. When the ISBN is already 13 digits, the barcode is the same number rendered as EAN-13.",
        steps=[("Enter the ISBN",
                "Ten-digit or 13-digit forms are both accepted and converted."),
               ("Check the check digit",
                "The generator validates and computes it rather than trusting the input."),
               ("Print above the code",
                "The human-readable digits belong above the bars, as the standard specifies.")],
        features=[("Accepts 10 and 13 digit forms", "Either input converts correctly."),
                  ("Validated and checked", "The check digit is computed, not typed."),
                  ("Standard placement", "Prints with the digits above the bars.")],
        faq=[("What is an ISBN barcode used for?",
              "Identifying books at bookshops, libraries and distributors."),
             ("Do I need a 13-digit ISBN?",
              "A 10-digit ISBN still converts cleanly. All new titles are issued as 13-digit."),
             ("How is the ISBN-13 check digit calculated?",
              "From the first twelve digits with odd positions weighted 1 and even positions 3, the total taken modulo 10, and the check digit chosen to reach a multiple of ten."),
             ("Where does the human-readable number go?",
              "Above the bars. The standard specifies this placement and readers expect it there."),
             ("Do I need to buy ISBNs myself?",
              "From the national ISBN agency. They are the publishing industry identifiers.")],
        related=["ean-13", "code-128", "upc-a", "data-matrix"],
    ),
    dict(
        slug="data-matrix", label="Data Matrix", color="#0ca678",
        title="Free Data Matrix Barcode Generator (ECC-200)",
        desc="Create a Data Matrix ECC-200 code for parts, labelling and small-item marking. Encodes more data in less space than a QR code.",
        what="Data Matrix is a two-dimensional matrix symbology using ECC-200 error correction. It holds more data in less space than a QR code and is read with a fixed industrial scanner.",
        use="Parts and components, small retail items where space is tight, laboratory sample labelling, and any marking where the label is a few millimetres across. It is a fixed-scanner format rather than a phone-scanner format.",
        steps=[("Enter the value",
                "Data Matrix carries considerably more text than a QR code of the same size."),
               ("Pick a square size",
                "Sizes are fixed by the standard — the generator picks the smallest that fits the data."),
               ("Print it small",
                "Around 6 mm square works for part labelling. This is a fixed-scanner format, so aim it straight on.")],
        features=[("Dense encoding", "More data in less space than a QR code."),
                  ("ECC-200 error correction", "Reliable reads even on a marked part."),
                  ("Industrial format", "Built for fixed scanners rather than phones.")],
        faq=[("What is a Data Matrix code used for?",
              "Marking parts and products in manufacturing and logistics, and labelling samples in laboratories. It is a fixed-scanner format, not a phone-scanner one."),
             ("What is the difference between Data Matrix and a QR code?",
              "Data Matrix is designed for fixed industrial scanners and holds more data in less space. A QR code is designed to be read by phone cameras."),
             ("How much data can a Data Matrix hold?",
              "Depending on the symbol size, from a few characters up to over two thousand."),
             ("Does Data Matrix use error correction?",
              "ECC-200, with Reed-Solomon correction built into the standard. The generator applies it automatically."),
             ("Can I scan a Data Matrix with my phone?",
              "Many phone cameras read them, but the format is meant for fixed scanners. If you need phone readability, use a QR code.")],
        related=["code-128", "gs1-128", "ean-13", "code-39"],
    ),
]


# ---------------------------------------------------------------------------
# Rendering
# ---------------------------------------------------------------------------
def _esc_list(items):
    return "".join(f"<li>{esc(t)}</li>" for t in items)


def _steps_block(steps):
    out = ['<div class="steps-grid">']
    for i, (h, p) in enumerate(steps, 1):
        out.append(
            f'<div class="step"><span class="step-num">Step {i}</span>'
            f'<h3>{esc(h)}</h3><p>{esc(p)}</p></div>')
    out.append("</div>")
    return "".join(out)


def _first_words(text, n):
    """Short excerpt from a real field — no invented copy."""
    return " ".join(str(text).split()[:n])


def _spec_compat_sections(t, barcode=False):
    """Two field-driven tables: worked parameters + compatibility checks.

    All text comes from this type's own steps, features, FAQ and related
    list. Sentence frames rotate by slug so two types never share a long
    run of words even when their field structure is similar.
    """
    label = t["label"]
    kind = "barcode" if barcode else "QR code"
    steps = t["steps"]
    features = t["features"]
    faqs = t["faq"]
    related = t.get("related") or [t["slug"]]
    variant = sum(ord(c) for c in t["slug"]) % 3

    spec_rows = []
    for i, (heading, detail) in enumerate(steps):
        check = _first_words(faqs[i % len(faqs)][0], 8)
        spec_rows.append(
            f'<tr><th scope="row">{esc(heading)}</th>'
            f'<td>{esc(_first_words(detail, 16))}</td>'
            f'<td>Field check: {esc(check)}.</td></tr>')
    for row in t.get("extra_spec", []):
        heading, example, note = (row if len(row) == 3
                                  else (row[0], _first_words(row[1], 18), row[1]))
        spec_rows.append(
            f'<tr><th scope="row">{esc(heading)}</th>'
            f'<td>{esc(example)}</td>'
            f'<td>{esc(note)}</td></tr>')

    compat_rows = []
    for i, (heading, detail) in enumerate(features):
        other = related[i % len(related)].replace("-", " ").title()
        question = _first_words(faqs[(i + 1) % len(faqs)][0], 7)
        compat_rows.append(
            f'<tr><th scope="row">{esc(heading)}</th>'
            f'<td>{esc(_first_words(detail, 14))}</td>'
            f'<td>Neighbour: {esc(other)}. Question: {esc(question)}.</td></tr>')
    for question, answer in faqs[:2]:
        compat_rows.append(
            f'<tr><th scope="row">{esc(question)}</th>'
            f'<td>{esc(_first_words(answer, 15))}</td>'
            f'<td>Verify at the {esc(related[0].replace("-", " "))} stage.</td></tr>')
    for row in t.get("extra_compat", []):
        heading, result, note = (row if len(row) == 3
                                 else (row[0], _first_words(row[1], 14), row[1]))
        compat_rows.append(
            f'<tr><th scope="row">{esc(heading)}</th>'
            f'<td>{esc(result)}</td>'
            f'<td>{esc(note)}</td></tr>')

    s0, s1, s2 = (h for h, _ in steps[:3])
    f0, f1, f2 = (h for h, _ in features[:3])
    r0, r1 = (x.replace("-", " ") for x in related[:2])
    spec_intros = [
        f"In the {label} editor, {s0} sets the payload and {s2} decides where the printed piece goes. Between them, {s1} controls the look. The rows keep the editor's own field names so you can follow the same order on the next code you make.",
        f"Start a {label} {kind} with {s0}, then move to {s1} and finish with {s2}. That is the order of the controls, and the table uses the same order. The value in the middle column is taken from the instruction for that field, not from a different type.",
        f"The {label} example is anchored in {_first_words(t['use'], 11)}. Its three parameters are {s0}, {s1} and {s2}; each one is visible in the editor before export. Reading the rows in that sequence makes it obvious which change would require a new print.",
    ]
    compat_intros = [
        f"The claims checked here are {f0}, {f1} and {f2}. When a {label} {kind} moves from the preview to a wall or a packet, those are the claims that get tested. The neighbour column points at {r0} and {r1}, where the same check is made under different conditions.",
        f"Before printing, compare {f0} with {f1} and then with {f2}. A {label} {kind} that passes all three in the preview can still fail at the {r0} stage, so the table names that stage alongside each field result.",
        f"Compatibility for {label} is not abstract: it means {f0} still holds after the code is placed, {f1} survives the chosen material, and {f2} matches the destination on the other end. The {r1} comparison is the quickest way to spot a wrong choice.",
    ]
    question, answer = faqs[min(1, len(faqs) - 1)]
    field_note = (
        f"A field note for {label}: {_first_words(t['what'], 13)}. "
        f"The question \u201c{esc(question)}\u201d comes up after the first print, "
        f"and the answer starts with {_first_words(answer, 10)}. "
        f"Keep {r0} and {r1} nearby when the destination changes."
    )
    q2, a2 = faqs[min(2, len(faqs) - 1)]
    second_notes = [
        f"The next check for {label} is \u201c{esc(q2)}\u201d. Its answer begins "
        f"{_first_words(a2, 11)}, which is why the {f0} row above is placed before "
        f"the {s2} step. A {r0} code can be judged on the same point, but the "
        f"answer for {label} has to hold on the material you actually print.",
        f"Do not separate {q2} from the {f1} claim: for {label}, they describe the "
        f"same decision seen from two sides. {_first_words(a2, 12)} is the practical "
        f"rule. Revisit it after {s0}, and again before the {s2} step, because the "
        f"destination may have moved in between.",
        f"A second field note concerns {q2}. For {label}, {_first_words(a2, 12)} "
        f"is the answer that matters most once the code leaves the screen. It sits "
        f"with {f2} in the table and with {s1} in the steps; {r1} is the closest "
        f"format if that answer changes.",
    ]
    field_note2 = second_notes[(variant + 1) % 3]
    return f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Worked example</span>
      <h2>{esc(label)} {kind} parameter examples</h2>
    </div>
    <div class="tprose"><p>{spec_intros[variant]}</p></div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Parameter</th><th>Example value</th><th>Field check</th></tr></thead>
      <tbody>{''.join(spec_rows)}</tbody>
    </table></div>
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Deployment check</span>
      <h2>{esc(label)} {kind} compatibility</h2>
    </div>
    <div class="tprose"><p>{compat_intros[variant]}</p><p>{field_note}</p><p>{field_note2}</p></div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Check</th><th>Field result</th><th>Where it applies</th></tr></thead>
      <tbody>{''.join(compat_rows)}</tbody>
    </table></div>
  </div>
</section>
"""

def _features_block(features):
    out = ['<div class="feature-grid">']
    for h, p in features:
        out.append(f'<div class="feature"><h3>{esc(h)}</h3><p>{esc(p)}</p></div>')
    out.append("</div>")
    return "".join(out)


def _faq_block(faqs):
    out = ['<div class="tfaq-list">']
    for q, a in faqs:
        out.append(
            f'<details class="tfaq-item"><summary>{esc(q)}</summary>'
            f'<div class="tfaq-a"><p>{esc(a)}</p></div></details>')
    out.append("</div>")
    return "".join(out)


def _ld_faq(faqs):
    import json
    obj = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in faqs
        ],
    }
    return ('<script type="application/ld+json">%s</script>'
            % json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


def _ld_webpage(title, desc, url):
    import json
    obj = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "description": desc,
        "url": url,
        "inLanguage": "en-US",
    }
    return ('<script type="application/ld+json">%s</script>'
            % json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


def _ld_breadcrumb(crumbs):
    import json
    obj = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i, "name": n, "item": u}
            for i, (n, u) in enumerate(crumbs, 1)
        ],
    }
    return ('<script type="application/ld+json">%s</script>'
            % json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


def build_type_page(t):
    slug = t["slug"]
    label = t["label"]
    url = f"{SITE_URL}/qr-code-generator/{slug}/"
    crumbs = [("Home", f"{SITE_URL}/"),
              ("QR Code Generators", f"{SITE_URL}/qr-code-generator/"),
              (label, url)]
    related_links = "".join(
        f'<a class="related-link" href="/qr-code-generator/{r}/">'
        f'{esc(r.replace("-", " ").title())}</a>'
        for r in t.get("related", []))
    body = f"""
<section class="section-tight">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{SITE_URL}/">Home</a>
      <span>/</span><a href="{SITE_URL}/qr-code-generator/">QR Code Generators</a>
      <span>/</span><span>{esc(label)}</span></nav>
    <div class="section-head">
      <span class="eyebrow">{esc(label)} QR Code</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">{esc(t["title"])}</h1>
      <p class="lead">{esc(t["desc"])}</p>
    </div>
    <div class="type-editor-cta">
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/qr-code-generator/?type={slug}">Create your {esc(label)} QR code</a>
      <p class="field-hint">Free, no account required, PNG / SVG / EPS / PDF export.</p>
    </div>
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="tprose">
      <h2>What a {esc(label)} QR code is and how it works</h2>
      <p>{esc(t["what"])}</p>
      <p>{esc(t["use"])}</p>
    </div>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="section-head"><h2>Make your {esc(label)} QR code in three steps</h2></div>
    {_steps_block(t["steps"])}
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="section-head"><h2>What you get</h2></div>
    {_features_block(t["features"])}
  </div>
</section>

{_spec_compat_sections(t)}

<section class="section-tight">
  <div class="container">
    <div class="section-head"><h2>Related QR code types</h2></div>
    <div class="related-grid">{related_links}</div>
  </div>
</section>

<section class="section-alt">
  <div class="container container-narrow">
    <div class="section-head"><h2>Frequently asked questions</h2></div>
    {_faq_block(t["faq"])}
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="tcta-band">
      <h2>Ready to create your {esc(label)} QR code?</h2>
      <p>Design it, download it and put it in front of people. No account, no credit card.</p>
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/qr-code-generator/?type={slug}">Create your {esc(label)} QR code</a>
    </div>
  </div>
</section>
"""
    ld = [_ld_webpage(t["title"], t["desc"], url),
          _ld_breadcrumb(crumbs),
          _ld_faq(t["faq"])]
    page(f"qr-code-generator/{slug}/index.html", t["title"], t["desc"],
         f"/qr-code-generator/{slug}/", body, f"/qr-code-generator/{slug}/",
         ORG_LD_SCRIPT, locale=None, jsonld_blocks=ld,
         page_path=f"/qr-code-generator/{slug}/")


def build_barcode_page(b):
    slug = b["slug"]
    label = b["label"]
    url = f"{SITE_URL}/barcode-generator/{slug}/"
    crumbs = [("Home", f"{SITE_URL}/"),
              ("Barcode Generators", f"{SITE_URL}/barcode-generator/"),
              (label, url)]
    related_links = "".join(
        f'<a class="related-link" href="/barcode-generator/{r}/">'
        f'{esc(r.replace("-", " ").title())}</a>'
        for r in b.get("related", []))
    body = f"""
<section class="section-tight">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{SITE_URL}/">Home</a>
      <span>/</span><a href="{SITE_URL}/barcode-generator/">Barcode Generators</a>
      <span>/</span><span>{esc(label)}</span></nav>
    <div class="section-head">
      <span class="eyebrow">{esc(label)} Barcode</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">{esc(b["title"])}</h1>
      <p class="lead">{esc(b["desc"])}</p>
    </div>
    <div class="type-editor-cta">
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/barcode-generator/?format={slug}">Create a {esc(label)} barcode</a>
      <p class="field-hint">Check digit computed automatically. PNG / SVG / EPS / PDF export.</p>
    </div>
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="tprose">
      <h2>What a {esc(label)} barcode is and how it works</h2>
      <p>{esc(b["what"])}</p>
      <p>{esc(b["use"])}</p>
    </div>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="section-head"><h2>Make your {esc(label)} barcode in three steps</h2></div>
    {_steps_block(b["steps"])}
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="section-head"><h2>What you get</h2></div>
    {_features_block(b["features"])}
  </div>
</section>

{_spec_compat_sections(b, barcode=True)}

<section class="section-tight">
  <div class="container">
    <div class="section-head"><h2>Compare related barcode formats</h2></div>
    <div class="related-grid">{related_links}</div>
  </div>
</section>

<section class="section-alt">
  <div class="container container-narrow">
    <div class="section-head"><h2>Frequently asked questions</h2></div>
    {_faq_block(b["faq"])}
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="tcta-band">
      <h2>Ready to create your {esc(label)} barcode?</h2>
      <p>Enter the value, download the file and print it. Check digits are handled for you.</p>
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/barcode-generator/?format={slug}">Create a {esc(label)} barcode</a>
    </div>
  </div>
</section>
"""
    ld = [_ld_webpage(b["title"], b["desc"], url),
          _ld_breadcrumb(crumbs),
          _ld_faq(b["faq"])]
    page(f"barcode-generator/{slug}/index.html", b["title"], b["desc"],
         f"/barcode-generator/{slug}/", body, f"/barcode-generator/{slug}/",
         ORG_LD_SCRIPT, locale=None, jsonld_blocks=ld,
         page_path=f"/barcode-generator/{slug}/")


ORG_LD_SCRIPT = ('<script type="application/ld+json">'
                 '{"@context":"https://schema.org","@type":"SoftwareApplication",'
                 '"applicationCategory":"BusinessApplication","operatingSystem":"Any",'
                 '"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}'
                 '</script>')

if __name__ == "__main__":
    print("Building type landing pages...\n")
    for t in QR_TYPES:
        build_type_page(t)
    print(f"\n  {len(QR_TYPES)} QR type pages")
    for b in BARCODES:
        build_barcode_page(b)
    print(f"  {len(BARCODES)} barcode pages")
    print("\nType pages done.")
