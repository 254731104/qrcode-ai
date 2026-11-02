"""Legal pages builder — run after build.py:  python build_legal.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import page, SITE
from content_data import ORG_LD

sys.stdout.reconfigure(encoding="utf-8")

UPDATED = "Last updated: October 2026"


def prose(sections):
    out = ['<div class="prose">', f'<p class="updated">{UPDATED}</p>']
    for item in sections:
        if isinstance(item, tuple):
            kind, content = item
            if kind == "h2":
                out.append(f"<h2>{content}</h2>")
            elif kind == "h3":
                out.append(f"<h3>{content}</h3>")
            elif kind == "ul":
                out.append("<ul>" + "".join(f"<li>{li}</li>" for li in content) + "</ul>")
            else:
                out.append(f"<p>{content}</p>")
        else:
            out.append(f"<p>{item}</p>")
    out.append("</div>")
    return "".join(out)


def legal_page(filename, title, desc, path, sections):
    body = f"""
<section class="section-tight">
  <div class="container container-narrow">
    <h1 style="font-size:clamp(28px,3.6vw,40px)">{title}</h1>
    {prose(sections)}
    <hr class="divider">
    <p class="field-hint">This document applies to this service and forms part of the agreement between you and the service operator.</p>
  </div>
</section>
"""
    page(filename, title, desc, path, body, "", ORG_LD)
    return body


legal_page(
    "legal/privacy-policy.html",
    "Privacy Policy",
    "How QR Code AI collects, uses, stores and protects data, including scan analytics, account information and your rights under GDPR and CCPA.",
    "/legal/privacy-policy.html",
    [
        ("h2", "1. Information we collect"),
        ("h3", "Information you provide"),
        ("p", "When you create an account we collect your name, email address, billing details and workspace preferences. When you contact support we keep the message and our reply so we have a record of the resolution."),
        ("h3", "Scan analytics"),
        ("p", "QR Code AI collects non-personal, anonymized data from scans, including scan locations, device types, times of scans, and total scan counts. This data is used to provide insights into engagement patterns without gathering personal identifiers."),
        ("h3", "Content you encode"),
        ("p", "The content you place inside a QR code — a URL, a WiFi password, a contact card — is processed in memory to produce the QR pattern. Static codes are generated on your device or on our servers in an ephemeral buffer that is discarded after the response is returned. We do not build a searchable index of the contents you generate."),
        ("h2", "2. How we use information"),
        ("ul", [
            "To provide, maintain and improve the service.",
            "To render scan analytics for codes you own.",
            "To detect and block fraudulent or abusive scans.",
            "To send service notices, billing receipts and security alerts.",
            "To comply with legal obligations and enforce our terms.",
        ]),
        ("h2", "3. Legal bases (GDPR)"),
        ("p", "We rely on contract performance for data needed to run your account, legitimate interests for security and service improvement, and consent for marketing email. You may withdraw consent at any time."),
        ("h2", "4. Sharing"),
        ("p", "We do not sell personal information. We share data only with subprocessors listed in our subprocessor register, and where required to comply with law or respond to valid legal process."),
        ("h2", "5. Retention"),
        ("ul", [
            "Account data: kept while your account is active, then deleted within 90 days.",
            "Scan analytics: retained for the period on your plan, then aggregated irreversibly.",
            "Support correspondence: retained for 24 months.",
            "Billing records: retained as required by tax law.",
        ]),
        ("h2", "6. Your rights"),
        ("p", "You may request access, correction, export, deletion, restriction or objection. If you are in the EU or UK you also have the right to lodge a complaint with your supervisory authority."),
        ("h2", "7. Security"),
        ("p", "Data is encrypted in transit with TLS 1.3 and at rest with AES-256. Access to production data follows least-privilege rules and is logged. QR codes are tamper-proof, GDPR-compliant, and run on encrypted servers with built-in anti-scam protection."),
        ("h2", "8. International transfers"),
        ("p", "Data may be processed outside your country of residence using Standard Contractual Clauses approved by the European Commission."),
        ("h2", "9. Children"),
        ("p", "The service is not directed at children under 13 and we do not knowingly collect their information."),
        ("h2", "10. Changes to this policy"),
        ("p", "Material changes are announced by email and in-product at least 14 days before they take effect."),
    ],
)

legal_page(
    "legal/terms-of-service.html",
    "Terms of Service",
    "The terms governing your use of QR Code AI, including acceptable use, intellectual property, payment, disclaimers and liability limits.",
    "/legal/terms-of-service.html",
    [
        ("h2", "1. Agreement"),
        ("p", "By accessing or using QR Code AI you agree to these terms. If you are using the service on behalf of an organization, you confirm you have authority to bind that organization."),
        ("h2", "2. Accounts"),
        ("ul", [
            "You must provide accurate registration information.",
            "You are responsible for activity under your account.",
            "Notify us promptly if you suspect unauthorized access.",
        ]),
        ("h2", "3. Acceptable use"),
        ("p", "You may not use the service to distribute malware, conduct phishing, impersonate another person or organization, evade technical restrictions, or generate content that is unlawful in your jurisdiction."),
        ("h2", "4. Your content"),
        ("p", "You retain all rights to the content you encode. You grant us only the narrow license needed to store, process and display that content in order to operate the service and provide scan analytics."),
        ("h2", "5. Intellectual property"),
        ("p", "The service, including its software, design, templates and generated artwork styles, is owned by QR Code AI and protected by intellectual property law. These terms grant a limited, revocable, non-exclusive license to use the service as intended."),
        ("h2", "6. Plans and payment"),
        ("ul", [
            "Free plan: no charge, no credit card, unlimited static codes.",
            "Paid plans: billed monthly or annually in advance, cancellable at any time.",
            "Refunds are issued pro-rata for unused prepaid periods, except where required otherwise by law.",
            "Prices exclude applicable taxes.",
        ]),
        ("h2", "7. Availability"),
        ("p", "We target high availability but do not guarantee uninterrupted service. Planned maintenance is announced in advance where practical."),
        ("h2", "8. Termination"),
        ("p", "You may stop using the service at any time. We may suspend or terminate an account that breaches these terms, with notice where the breach is curable."),
        ("h2", "9. Disclaimers"),
        ("p", "The service is provided on an \"as is\" and \"as available\" basis. We do not warrant that a generated code will scan in every reader, under every lighting condition, or at every size and distance."),
        ("h2", "10. Limitation of liability"),
        ("p", "To the maximum extent permitted by law, our aggregate liability is limited to the amount you paid us in the twelve months before the claim. We are not liable for indirect or consequential damages."),
        ("h2", "11. Governing law"),
        ("p", "These terms are governed by the laws applicable at our principal place of business, without regard to conflict-of-law rules."),
        ("h2", "12. Contact"),
        ("p", "Questions about these terms can be sent through the contact page."),
    ],
)

legal_page(
    "legal/dpa.html",
    "Data Processing Agreement",
    "The DPA governing how QR Code AI processes personal data on behalf of customers, including processing instructions, security measures and audit rights.",
    "/legal/dpa.html",
    [
        ("h2", "1. Scope"),
        ("p", "This Data Processing Agreement forms part of the agreement between you (the Controller) and QR Code AI (the Processor). It applies where we process personal data on your behalf in connection with the service."),
        ("h2", "2. Roles of the parties"),
        ("p", "You are the controller of the personal data you upload and the data your end users generate. QR Code AI acts as processor and processes that data only on your documented instructions."),
        ("h2", "3. Processing details"),
        ("h3", "Subject matter and duration"),
        ("p", "The subject matter is the operation of the QR code platform: account administration, code generation, short link resolution and scan analytics. Duration is the term of your subscription."),
        ("h3", "Categories of data"),
        ("ul", [
            "Account data: name, email, billing details.",
            "Customer content: the payloads you encode, including contact details or credentials such as WiFi passwords.",
            "End user data: anonymized scan events (time, coarse location, device class, referrer, UTM parameters).",
        ]),
        ("h3", "Nature of processing"),
        ("p", "Collection, storage, retrieval, consultation, use, aggregation, restriction and erasure — all strictly to provide the service."),
        ("h2", "4. Subprocessors"),
        ("p", "You authorize the use of the subprocessors listed in our public register. We give at least 30 days notice of intended additions, and you may object on reasonable data-protection grounds."),
        ("h2", "5. Security measures"),
        ("ul", [
            "TLS 1.3 in transit and AES-256 at rest.",
            "Least-privilege production access with audited logging.",
            "Annual third-party penetration testing.",
            "Documented incident response with 72-hour breach notification.",
        ]),
        ("h2", "6. Data subject requests"),
        ("p", "We assist you in responding to data subject requests. Where we receive a request directly, we forward it to you within three business days."),
        ("h2", "7. Audit"),
        ("p", "You may audit our compliance once per year, or after a material incident, on 30 days notice. We also offer a current SOC 2 Type II report under NDA."),
        ("h2", "8. International transfers"),
        ("p", "Transfers outside the EEA rely on Standard Contractual Clauses, supplemented by the UK Addendum where the UK is concerned."),
        ("h2", "9. Deletion"),
        ("p", "On termination we delete or irreversibly anonymize customer data within 90 days, except where retention is required by law."),
        ("h2", "10. Signatures"),
        ("p", "Signing our order form or using the service in production constitutes acceptance of this DPA."),
    ],
)

legal_page(
    "legal/subprocessors.html",
    "Subprocessors",
    "The complete register of subprocessors QR Code AI relies on, with the purpose and data categories each one handles, and the notice period for changes.",
    "/legal/subprocessors.html",
    [
        ("h2", "How we manage subprocessors"),
        ("p", "We maintain a short, auditable list of vendors that process customer data on our instructions. Each is bound by contract to our data-protection terms and security requirements. We give at least 30 days notice before adding a new subprocessor."),
        ("h2", "Register"),
        ("ul", [
            "<strong>Cloud hosting</strong> — infrastructure, encryption and backups. Data: all service data.",
            "<strong>Object storage and CDN</strong> — static assets and user uploads. Data: uploaded files and generated images.",
            "<strong>Payment processing</strong> — subscription billing and tax. Data: name, billing address, transaction records.",
            "<strong>Transactional email</strong> — receipts, security notices, password resets. Data: email address, name.",
            "<strong>Error monitoring</strong> — application diagnostics. Data: anonymized error traces; request bodies are redacted.",
            "<strong>Analytics</strong> — aggregate product usage. Data: pseudonymous identifiers, no scan content.",
        ]),
        ("h2", "Objection process"),
        ("p", "If you have a data-protection reason to object to a new subprocessor, notify us within the notice window. We will work in good faith to resolve the concern, and may offer an alternative or let you terminate the affected service without penalty."),
        ("h2", "Subprocessor changes"),
        ("p", "Material updates are posted on this page with an effective date. Historical changes are listed below so you can audit the sequence over time."),
    ],
)

legal_page(
    "legal/license.html",
    "License",
    "Terms governing use of QR Code AI output, brand assets, fonts and templates, including commercial rights and prohibited uses.",
    "/legal/license.html",
    [
        ("h2", "1. Output license"),
        ("p", "QR codes, QR code artwork and images you generate are yours. We claim no ownership of your generated output and impose no royalty or attribution requirement on it."),
        ("h2", "2. Commercial use"),
        ("p", "You may use generated codes in commercial materials — packaging, print, signage, digital campaigns — on any plan, including the free tier."),
        ("h2", "3. Brand assets"),
        ("p", "The QR Code AI name, logo, product screenshots and marketing copy are trademarks of their owner. You may not use them in a way that suggests endorsement, affiliation or partnership without written permission. This restriction does not apply to fair use references such as reviews or tutorials."),
        ("h2", "4. Fonts"),
        ("p", "The interface is set in Gabarito and TWK Issey. Both are distributed under licenses that permit embedding in web pages and documents. Redistribution of the font binaries themselves is not permitted beyond the terms of their respective licenses."),
        ("h2", "5. Templates"),
        ("p", "Template designs may be used freely in personal and commercial work. You may not resell templates as a competing product or include them in a template library you distribute."),
        ("h2", "6. Third-party content"),
        ("p", "Content you upload remains subject to your own rights and obligations. You confirm you have the necessary rights to upload and encode it."),
        ("h2", "7. Reverse engineering"),
        ("p", "You may not attempt to reverse engineer, decompile or extract source code from the service except where such restriction is prohibited by applicable law."),
        ("h2", "8. No warranty on output"),
        ("p", "We do not warrant that a generated code will scan in every reader, at every size or under every condition. Test your code in the target environment before large-scale printing."),
    ],
)

legal_page(
    "legal/sla.html",
    "Service Level Agreement",
    "QR Code AI uptime commitments, measurement methodology, service credits and planned maintenance terms for paid plans.",
    "/legal/sla.html",
    [
        ("h2", "1. Commitment"),
        ("p", "For paid plans we commit to a monthly uptime percentage, measured as the fraction of minutes in the month during which the generation and short-link resolution APIs return a successful response."),
        ("h2", "2. Targets"),
        ("ul", [
            "Pro plan — 99.9% monthly uptime.",
            "Team plan — 99.95% monthly uptime, with a 99.99% latency target on link resolution.",
        ]),
        ("h2", "3. Measurement"),
        ("p", "Uptime is measured from external probes at five-minute intervals. Planned maintenance announced at least 48 hours in advance is excluded from the calculation."),
        ("h2", "4. Service credits"),
        ("ul", [
            "Below 99.9% but at or above 99.0% — 10% of the monthly fee.",
            "Below 99.0% but at or above 95.0% — 25% of the monthly fee.",
            "Below 95.0% — 50% of the monthly fee.",
        ]),
        ("p", "Credits are applied automatically to the next invoice; no claim submission is required for incidents we already detect."),
        ("h2", "5. Support response targets"),
        ("ul", [
            "Pro — first response within 8 business hours.",
            "Team — first response within 4 business hours.",
            "Sev-1 incidents — acknowledgement within 1 hour, 24/7.",
        ]),
        ("h2", "6. Exclusions"),
        ("p", "Uptime commitments do not apply to beta features, third-party services you embed, or failures caused by your own configuration, such as DNS or firewall settings on your side."),
        ("h2", "7. Reporting"),
        ("p", "A monthly availability report is available in the dashboard, with per-endpoint breakdown and incident history for the trailing twelve months."),
    ],
)

legal_page(
    "legal/report-abuse.html",
    "Report Abuse",
    "Report a malicious, misleading or infringing QR code created with QR Code AI. Reviewed within 24 hours with enforcement action where warranted.",
    "/legal/report-abuse.html",
    [
        ("h2", "Report a QR code"),
        ("p", "If you scanned a QR code that led to malware, a phishing page, an impersonation profile, or content that infringes your rights, report it here. Include the URL, when you scanned it, and a screenshot if you have one."),
        ("h2", "What happens next"),
        ("ul", [
            "Triage within 24 hours by the trust and safety team.",
            "If the code is confirmed malicious, the destination is blocked globally and existing short links are disabled.",
            "The creator is notified and, where the abuse is severe, the account is suspended.",
            "You are informed of the outcome when the review closes.",
        ]),
        ("h2", "Built-in protections"),
        ("p", "QR Code AI already ships with anti-scam protection that flags newly registered domains, homograph characters and known phishing infrastructure before a code is distributed. Reporting complements these by covering content that passes automated checks."),
        ("h2", "What we cannot do"),
        ("p", "We cannot remove content hosted on third-party sites, take down an account on another platform, or investigate activity where the QR code was created outside our service. For those, report to the relevant hosting provider or platform."),
        ("h2", "Legal process"),
        ("p", "Subpoenas and court orders are handled by our legal team. Submit legal process to the address in your order form, including the case number and the requested scope."),
    ],
)

legal_page(
    "legal/affiliate-program-terms.html",
    "Affiliate Program Terms",
    "Terms governing participation in the QR Code AI affiliate program, including eligibility, commission attribution, brand use and termination.",
    "/legal/affiliate-program-terms.html",
    [
        ("h2", "1. Eligibility"),
        ("p", "The program is open to individuals and businesses with an established audience in digital media, education, software, retail or marketing. Applications are reviewed and approval is at our discretion."),
        ("h2", "2. Commissions"),
        ("ul", [
            "Starter tier — 20% of net subscription revenue.",
            "Pro tier — 30%, with a 60-day cookie window.",
            "Studio tier — 40%, with a 90-day cookie window.",
            "Commissions are paid monthly in arrears, net of refunds and chargebacks.",
        ]),
        ("h2", "3. Attribution"),
        ("p", "A conversion is attributed to the last qualifying affiliate link that the customer clicked within the cookie window. Self-referrals, incentivized clicks and purchases made through coupon sites are not eligible."),
        ("h2", "4. Brand use"),
        ("p", "You may use approved brand assets and copy the provided promotional templates. You may not make performance claims we have not made, bid on our trademarks in paid search, or extend the brand in a way that confuses users about affiliation."),
        ("h2", "5. Disclosure"),
        ("p", "Where your jurisdiction requires it, disclose your affiliate relationship clearly and conspicuously. FTC, ASA and comparable rules in other markets apply to your promotions."),
        ("h2", "6. Prohibited promotion"),
        ("p", "No spam, no incentivized traffic, no misleading claims of earnings, and no bidding on our brand name or close variants in search or social ads."),
        ("h2", "7. Termination"),
        ("p", "Either party may end participation with 30 days notice. Earnings accrued before termination remain payable for the usual payout cycle."),
        ("h2", "8. Tax"),
        ("p", "You are responsible for your own tax obligations. We report payments where local law requires it."),
    ],
)

print("\nLegal pages done.")
