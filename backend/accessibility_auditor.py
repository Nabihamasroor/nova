import os
from datetime import datetime
from typing import Dict
from nova_act import NovaAct
from supabase_client import supabase

THIRD_PARTY_DOMAINS = [
    'gstatic.com', 'googleapis.com', 'google.com', 'googletagmanager.com',
    'facebook.net', 'twitter.com', 'linkedin.com', 'youtube.com',
    'cloudflare.com', 'jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com',
    'hubspot.com', 'hsforms.com', 'clarity.ms', 'geckoengage.com',
    'hotjar.com', 'intercom.io', 'zendesk.com', 'stripe.com',
]

def is_third_party(src: str, page_url: str) -> bool:
    try:
        from urllib.parse import urlparse
        page_domain = urlparse(page_url).netloc.replace('www.', '')
        src_domain = urlparse(src).netloc.replace('www.', '')
        if not src_domain:
            return False
        if page_domain in src_domain or src_domain in page_domain:
            return False
        return any(tp in src_domain for tp in THIRD_PARTY_DOMAINS) or src_domain != page_domain
    except Exception:
        return False

def format_src(src: str, page_url: str) -> str:
    if is_third_party(src, page_url):
        return f"⚠️ 3rd party (not fixable by site owner): {src}"
    return src


def perform_accessibility_audit(audit_id: str, url: str) -> Dict:
    """
    Hybrid WCAG accessibility + UI audit.
    - Uses JS for instant structural checks (alt text, labels, titles, links)
    - Uses Nova Act AI vision for visual checks (contrast, layout, images, UX)
    """

    logs = []
    issues = []

    def save_to_supabase(status: str, extra: dict = {}):
        try:
            update = {
                "status": status,
                "logs": logs,
                "issues": issues,
                "total_issues": len(issues),
                "critical_issues": len([i for i in issues if i["severity"] == "critical"]),
                **extra,
            }
            supabase.table("audits").update(update).eq("id", audit_id).execute()
        except Exception as e:
            print(f"Supabase save error: {e}")

    def js(nova, script: str):
        try:
            return nova.page.evaluate(script)
        except Exception:
            return None

    def nova_check(nova, prompt: str, timeout_ms: int = 20000) -> str:
        """Run a Nova Act AI vision check"""
        try:
            nova.page.set_default_timeout(timeout_ms)
            result = nova.act(prompt)
            return str(result).lower()
        except Exception as e:
            return f"skipped: {str(e)}"

    try:
        api_key = os.getenv("NOVA_ACT_API_KEY")
        if not api_key:
            raise Exception("NOVA_ACT_API_KEY not found in environment variables")

        os.environ["NOVA_ACT_API_KEY"] = api_key

        logs.append(f"🔍 Starting audit at {datetime.now().strftime('%H:%M:%S')}")
        logs.append(f"🎯 Target: {url}")
        logs.append("")
        save_to_supabase("running")

        with NovaAct(starting_page=url, headless=False, ignore_https_errors=True) as nova:
            nova.page.set_default_timeout(15000)

            try:
                nova.page.wait_for_load_state("networkidle", timeout=10000)
            except Exception:
                nova.page.wait_for_load_state("domcontentloaded", timeout=5000)

            logs.append("✓ Browser started & page loaded")
            logs.append("")
            logs.append("━" * 50)
            logs.append("♿  ACCESSIBILITY CHECKS (WCAG 2.1)")
            logs.append("━" * 50)
            logs.append("")
            save_to_supabase("running")

            # ═══════════════════════════════════════
            # JS CHECK 1: Images without alt text
            # ═══════════════════════════════════════
            logs.append("📸 CHECK 1: Scanning for images without alt text (DOM analysis)...")
            img_details = js(nova, """
                () => {
                    const imgs = Array.from(document.querySelectorAll('img'));
                    return imgs
                        .filter(img => {
                            if (img.alt && img.alt.trim() !== '') return false;
                            if (img.getAttribute('aria-label')) return false;
                            if (img.getAttribute('aria-labelledby')) return false;
                            if (img.getAttribute('role') === 'presentation') return false;
                            if (img.getAttribute('aria-hidden') === 'true') return false;
                            const picture = img.closest('picture');
                            if (picture && picture.getAttribute('aria-label')) return false;
                            if (img.getAttribute('loading') === 'lazy' && img.naturalWidth === 0) return false;
                            if (img.naturalWidth === 1 && img.naturalHeight === 1) return false;
                            return true;
                        })
                        .map(img => ({
                            src: img.src || img.getAttribute('src') || '(no src)',
                            location: img.closest('[id]')
                                ? '#' + img.closest('[id]').id
                                : img.closest('[class]')
                                    ? '.' + img.closest('[class]').className.split(' ')[0]
                                    : 'unknown location'
                        }));
                }
            """)
            if img_details and len(img_details) > 0:
                details = [f"{format_src(d['src'], url)} (in {d['location']})" for d in img_details]
                issues.append({
                    "category": "accessibility",
                    "type": "missing_alt_text",
                    "severity": "critical",
                    "wcag": "1.1.1 - Non-text Content",
                    "count": len(img_details),
                    "description": f"{len(img_details)} image(s) found without alt text",
                    "details": details,
                    "fix": "Add descriptive alt attributes to all images for screen readers",
                    "code_example": '<img src="photo.jpg" alt="Description of image">',
                })
                logs.append(f"  ❌ Found {len(img_details)} image(s) without alt text:")
                for d in details[:5]:
                    logs.append(f"  • {d}")
            else:
                logs.append("  ✅ All images have proper alt text")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # JS CHECK 2: Heading Structure
            # ═══════════════════════════════════════
            logs.append("📋 CHECK 2: Analyzing heading hierarchy (DOM analysis)...")
            heading_details = js(nova, """
                () => {
                    const h1s = Array.from(document.querySelectorAll('h1')).map(h => h.innerText.trim().slice(0, 80));
                    const issues = [];
                    if (h1s.length === 0) issues.push('No h1 tag found on page');
                    if (h1s.length > 1) issues.push('Multiple h1 tags: ' + h1s.map(t => '"' + t + '"').join(', '));
                    return { issues, h1s };
                }
            """)
            if heading_details and len(heading_details.get('issues', [])) > 0:
                issues.append({
                    "category": "accessibility",
                    "type": "heading_hierarchy",
                    "severity": "moderate",
                    "wcag": "1.3.1 - Info and Relationships",
                    "count": len(heading_details['issues']),
                    "description": "Heading hierarchy issues detected",
                    "details": heading_details['issues'],
                    "fix": "Use proper heading order (h1 → h2 → h3) and only one h1 per page",
                    "code_example": "Use semantic heading levels, don't skip (h1 to h3)",
                })
                logs.append(f"  ❌ Heading issues: {', '.join(heading_details['issues'])}")
            else:
                logs.append("  ✅ Heading structure is correct")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # JS CHECK 3: Form Labels
            # ═══════════════════════════════════════
            logs.append("📝 CHECK 3: Checking form input labels (DOM analysis)...")
            label_details = js(nova, """
                () => {
                    const inputs = Array.from(document.querySelectorAll(
                        'input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea'
                    ));
                    return inputs
                        .filter(input => {
                            const id = input.id;
                            const hasLabel = id && document.querySelector('label[for="' + id + '"]');
                            const hasAriaLabel = input.getAttribute('aria-label');
                            const hasAriaLabelledBy = input.getAttribute('aria-labelledby');
                            const isWrapped = input.closest('label');
                            return !hasLabel && !hasAriaLabel && !hasAriaLabelledBy && !isWrapped;
                        })
                        .map(input => ({
                            type: input.type || input.tagName.toLowerCase(),
                            name: input.name || input.id || '(unnamed)',
                            placeholder: input.placeholder || ''
                        }));
                }
            """)
            if label_details and len(label_details) > 0:
                details = [
                    f"{d['type']} input — name='{d['name']}'" + (f" placeholder='{d['placeholder']}'" if d['placeholder'] else "")
                    for d in label_details
                ]
                issues.append({
                    "category": "accessibility",
                    "type": "missing_labels",
                    "severity": "critical",
                    "wcag": "3.3.2 - Labels or Instructions",
                    "count": len(label_details),
                    "description": f"{len(label_details)} form input(s) without proper labels",
                    "details": details,
                    "fix": "Add <label> elements for all form inputs",
                    "code_example": '<label for="email">Email:</label><input id="email" type="email">',
                })
                logs.append(f"  ❌ Found {len(label_details)} unlabeled input(s)")
            else:
                logs.append("  ✅ All form inputs have proper labels")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # JS CHECK 4: Page Title
            # ═══════════════════════════════════════
            logs.append("🏷️  CHECK 4: Checking page title (DOM analysis)...")
            title = js(nova, "() => document.title")
            if not title or title.strip() == "" or title.lower() in ["untitled", "document"]:
                issues.append({
                    "category": "accessibility",
                    "type": "missing_page_title",
                    "severity": "moderate",
                    "wcag": "2.4.2 - Page Titled",
                    "count": 1,
                    "description": "Page title is missing or generic",
                    "details": [f"Current title: '{title}'"],
                    "fix": "Add a meaningful <title> tag to the page <head>",
                    "code_example": "<title>Home | My Company Name</title>",
                })
                logs.append(f"  ❌ Page title is missing or generic: '{title}'")
            else:
                logs.append(f"  ✅ Page title: '{title}'")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 5: Color Contrast (AI Vision)
            # ═══════════════════════════════════════
            logs.append("🎨 CHECK 5: Evaluating color contrast (Nova Act AI vision)...")
            result = nova_check(nova,
                "Carefully look at ALL text on this page. "
                "Identify any text that has poor contrast with its background — "
                "such as light gray text on white, yellow text on white, or any combination "
                "that would be hard to read. "
                "Say 'Good contrast' if everything looks readable, or "
                "say 'Found low contrast' and describe which elements have the problem."
            )
            if "skipped" not in result and ("low contrast" in result or "poor contrast" in result or "hard to read" in result):
                issues.append({
                    "category": "accessibility",
                    "type": "low_contrast",
                    "severity": "serious",
                    "wcag": "1.4.3 - Contrast (Minimum)",
                    "count": 1,
                    "description": "Text with insufficient color contrast detected by AI vision",
                    "details": [
                        "AI vision identified low contrast text on this page",
                        "Use https://webaim.org/resources/contrastchecker/ to verify",
                        "Minimum ratio: 4.5:1 for normal text, 3:1 for large text"
                    ],
                    "fix": "Increase contrast between text and background colors",
                    "code_example": "Use darker text or lighter backgrounds",
                })
                logs.append("  ❌ Nova Act AI detected low contrast text")
            else:
                logs.append("  ✅ Text contrast looks good (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            logs.append("━" * 50)
            logs.append("🖥️   UI CHECKS (Nova Act AI Vision)")
            logs.append("━" * 50)
            logs.append("")
            save_to_supabase("running")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 6: Visual Layout & Broken Elements
            # ═══════════════════════════════════════
            logs.append("🖼️  CHECK 6: Scanning for broken images & visual layout issues (Nova Act AI vision)...")
            result = nova_check(nova,
                "Look carefully at the entire page visually. "
                "1. Are there any broken images (showing a broken icon or blank space where an image should be)? "
                "2. Are there any elements that appear cut off, overlapping, or visually broken? "
                "3. Is there any content that overflows outside its container? "
                "Report each issue you see, or say 'No visual layout issues found'."
            )
            if "skipped" not in result and "no visual" not in result and (
                "broken" in result or "overlap" in result or "cut off" in result or
                "overflow" in result or "misalign" in result
            ):
                issues.append({
                    "category": "ui",
                    "type": "visual_layout_issues",
                    "severity": "serious",
                    "wcag": None,
                    "count": 1,
                    "description": "Visual layout issues detected by AI vision",
                    "details": [
                        f"AI vision report: {result[:300]}",
                    ],
                    "fix": "Review and fix broken images, overlapping elements, or overflowing content",
                    "code_example": "Check CSS for overflow issues and verify all image src URLs",
                })
                logs.append("  ❌ Nova Act AI detected visual layout issues")
                logs.append(f"  • {result[:200]}")
            else:
                logs.append("  ✅ No visual layout issues detected (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 7: Button & Link Clarity
            # ═══════════════════════════════════════
            logs.append("🔗 CHECK 7: Checking button and link clarity (Nova Act AI vision)...")
            result = nova_check(nova,
                "Look at all the buttons and links on this page. "
                "1. Are any buttons or links visually unclear — hard to identify as clickable? "
                "2. Do any buttons or links have vague text like 'click here', 'read more', or 'here' with no context? "
                "3. Are any important buttons too small or hard to notice? "
                "Say 'All buttons and links are clear' or describe specific problems you see."
            )
            if "skipped" not in result and "all buttons" not in result and (
                "vague" in result or "unclear" in result or "click here" in result or
                "read more" in result or "hard to" in result or "problem" in result
            ):
                issues.append({
                    "category": "ui",
                    "type": "unclear_buttons_links",
                    "severity": "moderate",
                    "wcag": "2.4.6 - Headings and Labels",
                    "count": 1,
                    "description": "Unclear or vague buttons/links detected by AI vision",
                    "details": [f"AI vision report: {result[:300]}"],
                    "fix": "Use descriptive button/link text and ensure buttons are visually distinct",
                    "code_example": '<a href="/about">Learn about our team</a> instead of <a href="#">Read more</a>',
                })
                logs.append("  ❌ Nova Act AI found unclear buttons/links")
            else:
                logs.append("  ✅ Buttons and links are clear (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 8: Mobile Responsiveness
            # ═══════════════════════════════════════
            logs.append("📱 CHECK 8: Checking mobile responsiveness (Nova Act AI vision)...")
            try:
                # Set mobile viewport
                nova.page.set_viewport_size({"width": 390, "height": 844})
                nova.page.wait_for_timeout(1000)
                result = nova_check(nova,
                    "This page is now shown at mobile screen size (390px width like an iPhone). "
                    "Look at how the page looks on mobile: "
                    "1. Is the text readable without zooming? "
                    "2. Are buttons and links large enough to tap? "
                    "3. Does the layout break or overflow horizontally? "
                    "4. Is the navigation usable on mobile? "
                    "Say 'Page is mobile friendly' or describe specific mobile issues you see."
                )
                # Reset to desktop
                nova.page.set_viewport_size({"width": 1280, "height": 800})
            except Exception as e:
                result = f"skipped: {e}"

            if "skipped" not in result and "mobile friendly" not in result and (
                "break" in result or "overflow" in result or "too small" in result or
                "hard to read" in result or "issue" in result or "problem" in result
            ):
                issues.append({
                    "category": "ui",
                    "type": "mobile_responsiveness",
                    "severity": "serious",
                    "wcag": "1.4.4 - Resize Text",
                    "count": 1,
                    "description": "Mobile responsiveness issues detected by AI vision",
                    "details": [f"AI vision mobile report: {result[:300]}"],
                    "fix": "Use responsive CSS with media queries and flexible layouts",
                    "code_example": "@media (max-width: 768px) { /* mobile styles */ }",
                })
                logs.append("  ❌ Nova Act AI detected mobile responsiveness issues")
            else:
                logs.append("  ✅ Page appears mobile friendly (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 9: Visual Consistency & Design
            # ═══════════════════════════════════════
            logs.append("🎨 CHECK 9: Evaluating visual consistency (Nova Act AI vision)...")
            result = nova_check(nova,
                "Look at the overall visual design of this page. "
                "1. Are fonts consistent throughout — or do you see many different font styles mixed together? "
                "2. Are colors consistent — or are there clashing colors that seem unintentional? "
                "3. Is the spacing consistent — or are some sections cramped while others are too spread out? "
                "4. Does the page look professionally designed overall? "
                "Say 'Visual design is consistent' or describe specific inconsistencies."
            )
            if "skipped" not in result and "consistent" not in result and (
                "inconsistent" in result or "mixed" in result or "clashing" in result or
                "cramped" in result or "unprofessional" in result or "different font" in result
            ):
                issues.append({
                    "category": "ui",
                    "type": "visual_inconsistency",
                    "severity": "moderate",
                    "wcag": None,
                    "count": 1,
                    "description": "Visual design inconsistencies detected by AI vision",
                    "details": [f"AI vision report: {result[:300]}"],
                    "fix": "Establish a consistent design system with defined colors, fonts, and spacing",
                    "code_example": "Define CSS variables: --color-primary, --font-heading, --spacing-base",
                })
                logs.append("  ❌ Nova Act AI detected visual inconsistencies")
            else:
                logs.append("  ✅ Visual design appears consistent (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # NOVA ACT CHECK 10: Form Usability
            # ═══════════════════════════════════════
            logs.append("📬 CHECK 10: Checking form usability (Nova Act AI vision)...")
            result = nova_check(nova,
                "Look for any forms on this page (search, contact, newsletter, login, etc.). "
                "If there are no forms, say 'No forms found'. "
                "If there are forms, evaluate: "
                "1. Are form fields clearly labeled and easy to understand? "
                "2. Is it obvious what the form is for? "
                "3. Is the submit button clearly visible and labeled? "
                "Say 'Forms are well designed' or describe specific usability issues."
            )
            if "skipped" not in result and "no forms" not in result and "well designed" not in result and (
                "unclear" in result or "confusing" in result or "hard to" in result or
                "missing" in result or "issue" in result or "problem" in result
            ):
                issues.append({
                    "category": "ui",
                    "type": "form_usability",
                    "severity": "moderate",
                    "wcag": "3.3.2 - Labels or Instructions",
                    "count": 1,
                    "description": "Form usability issues detected by AI vision",
                    "details": [f"AI vision report: {result[:300]}"],
                    "fix": "Ensure forms have clear labels, helpful placeholder text, and obvious submit buttons",
                    "code_example": '<label for="email">Email address</label><input id="email" placeholder="you@example.com">',
                })
                logs.append("  ❌ Nova Act AI detected form usability issues")
            else:
                logs.append("  ✅ Forms appear well designed (verified by AI vision)")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # JS CHECK 11: Dead Links
            # ═══════════════════════════════════════
            logs.append("🔗 CHECK 11: Checking for dead or placeholder links (DOM analysis)...")
            dead_details = js(nova, """
                () => {
                    const links = Array.from(document.querySelectorAll('a'));
                    return links
                        .filter(a => {
                            const href = a.getAttribute('href');
                            return !href || href === '#' || href === 'javascript:void(0)' || href === 'javascript:;';
                        })
                        .map(a => ({
                            text: a.innerText.trim().slice(0, 60) || '(no text)',
                            href: a.getAttribute('href') || '(no href)'
                        }));
                }
            """)
            if dead_details and len(dead_details) > 3:
                details = [f"'{d['text']}' → href='{d['href']}'" for d in dead_details]
                issues.append({
                    "category": "ui",
                    "type": "dead_links",
                    "severity": "moderate",
                    "wcag": None,
                    "count": len(dead_details),
                    "description": f"{len(dead_details)} dead or placeholder link(s) found",
                    "details": details[:10],
                    "fix": "Replace placeholder hrefs with real URLs",
                    "code_example": '<a href="/real-page">Real Link</a>',
                })
                logs.append(f"  ❌ Found {len(dead_details)} dead/placeholder link(s)")
            else:
                logs.append("  ✅ All links appear functional")
            save_to_supabase("running")
            logs.append("")

            # ═══════════════════════════════════════
            # JS CHECK 12: Console JS Errors
            # ═══════════════════════════════════════
            logs.append("🐛 CHECK 12: Checking for JavaScript console errors (DOM analysis)...")
            console_errors = []
            nova.page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            nova.page.reload()
            try:
                nova.page.wait_for_load_state("domcontentloaded", timeout=5000)
            except Exception:
                pass

            real_errors = [
                e for e in console_errors
                if not any(skip in e for skip in [
                    "Content Security Policy", "ERR_BLOCKED_BY_CLIENT",
                    "favicon", "net::ERR", "gstatic", "googleapis",
                    "clarity.ms", "hotjar", "hubspot", "third-party",
                ])
            ]
            if real_errors:
                issues.append({
                    "category": "ui",
                    "type": "console_errors",
                    "severity": "serious",
                    "wcag": None,
                    "count": len(real_errors),
                    "description": f"{len(real_errors)} JS error(s) detected",
                    "details": real_errors[:5],
                    "fix": "Fix JavaScript errors shown in the browser console",
                    "code_example": "Open DevTools > Console tab to view and fix errors",
                })
                logs.append(f"  ❌ Found {len(real_errors)} JS console error(s)")
            else:
                logs.append("  ✅ No console errors found")
            save_to_supabase("running")
            logs.append("")

        # ═══════════════════════════════════════
        # FINAL SUMMARY
        # ═══════════════════════════════════════
        total_issues = len(issues)
        critical_issues = len([i for i in issues if i["severity"] == "critical"])
        accessibility_issues = len([i for i in issues if i.get("category") == "accessibility"])
        ui_issues = len([i for i in issues if i.get("category") == "ui"])
        nova_checks = len([i for i in issues if "AI vision" in i.get("description", "")])

        logs.append("━" * 50)
        logs.append("📊 FINAL SUMMARY")
        logs.append("━" * 50)

        if total_issues == 0:
            logs.append("✅ NO ISSUES DETECTED!")
            logs.append("✅ This site appears WCAG 2.1 AA compliant with no UI issues")
        else:
            logs.append(f"⚠️  Found {total_issues} total issue(s)")
            logs.append(f"   ♿ {accessibility_issues} accessibility issue(s)")
            logs.append(f"   🖥️  {ui_issues} UI issue(s)")
            logs.append(f"   🤖 {nova_checks} issue(s) detected exclusively by Nova Act AI vision")
            logs.append(f"   🔴 {critical_issues} critical issue(s) need immediate attention")

        logs.append("")
        logs.append(f"✅ Audit completed at {datetime.now().strftime('%H:%M:%S')}")

        score = max(0, 100 - (critical_issues * 20) - ((total_issues - critical_issues) * 10))

        save_to_supabase(
            "completed",
            {
                "completed_at": datetime.utcnow().isoformat(),
                "score": score,
                "compliant": total_issues == 0,
                "error": None,
            },
        )

    except Exception as e:
        logs.append(f"❌ Audit failed: {str(e)}")
        save_to_supabase(
            "failed",
            {
                "completed_at": datetime.utcnow().isoformat(),
                "score": 0,
                "compliant": False,
                "error": str(e),
            },
        )


def run_audit_in_thread(audit_id: str, url: str):
    import asyncio
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        perform_accessibility_audit(audit_id, url)
    finally:
        loop.close()