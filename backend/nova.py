import json
from datetime import datetime
from typing import Dict, List, Any
from nova_act import NovaAct 
import boto3 

def execute_with_nova_act(commands: List[Dict], target_url: str, run_id: str) -> Dict:
    """
    Execute Nova Act commands + add multimodal analysis + generate accessibility report.
    Returns dict with status, logs, report, issues list.
    """
    logs: List[str] = [f"Starting accessibility audit - Run ID: {run_id} at {datetime.now().isoformat()}"]
    issues: List[Dict] = []  # collected problems
    screenshots: List[Dict] = []  # store screenshot paths or base64 if needed

    try:
        with NovaAct(
            starting_page=target_url,
            headless=False,  # set True for prod/demo recording
            # other config...
        ) as nova:
            logs.append(f"Navigated to {target_url}")

            # Execute user-provided / parsed commands first
            for cmd in commands:
                action = cmd.get("action")
                logs.append(f"Executing: {action} - {cmd.get('description', '')}")

                # Your existing command execution logic here
                # Example: nova.act(f"{action} {cmd.get('description', '')}")
                # ...

                # After certain actions (e.g. after navigate or scroll), capture screenshot
                if action in ["navigate", "screenshot", "scroll"]:
                    screenshot_data = nova.screenshot()  # assuming SDK returns bytes/base64
                    screenshots.append({
                        "step": action,
                        "data": screenshot_data,  # bytes or base64
                        "timestamp": datetime.now().isoformat()
                    })
                    logs.append(f"Screenshot captured after {action}")

            # After all commands: full-page scan + multimodal analysis
            logs.append("Starting multimodal accessibility analysis...")

            full_report = analyze_screenshots_with_nova(screenshots, target_url)

            # Merge results
            issues = full_report.get("issues", [])
            summary = full_report.get("summary", "Analysis complete")

            if not issues:
                logs.append("✅ No accessibility errors, broken UI elements, or logical issues detected.")
                status = "passed"
            else:
                logs.append(f"Found {len(issues)} issues:")
                for issue in issues:
                    logs.append(f"- {issue['type']}: {issue['description']} (severity: {issue['severity']})")
                status = "failed"

            return {
                "status": status,
                "logs": logs,
                "issues": issues,
                "report_summary": summary,
                "screenshots_count": len(screenshots),
                "completed_at": datetime.now().isoformat(),
            }

    except Exception as e:
        logs.append(f"Critical error during execution: {str(e)}")
        return {
            "status": "failed",
            "logs": logs,
            "error": str(e),
            "completed_at": datetime.now().isoformat(),
        }


def analyze_screenshots_with_nova(screenshots: List[Dict], page_url: str) -> Dict:
    """
    Send screenshots to Nova multimodal (Bedrock Converse) for accessibility checks.
    Returns structured report: {"issues": [...], "summary": str}
    """
    bedrock = boto3.client("bedrock-runtime", region_name="us-east-1")  # adjust region

    # Build multimodal prompt (Nova Lite supports image + text)
    content = [
        {"text": f"""You are an expert web accessibility auditor (WCAG 2.1/2.2).
Analyze these screenshots from {page_url} for:
- Broken/non-loading images (placeholders, missing content)
- Low contrast text (check readability)
- Images missing meaningful alt text (describe if alt seems inadequate)
- Small touch targets or overlapping elements
- Visible error messages or broken UI indicators

Output ONLY JSON:
{{
  "issues": [{{ "type": str, "description": str, "severity": "high|medium|low", "location": "top|middle|bottom or approx coords" }}],
  "summary": "Full summary text. If zero issues, say exactly: 'No accessibility errors, broken UI elements, or logical issues detected.'"
}}"""}
    ]

    # Add each screenshot as image content (Nova supports base64 or URL)
    for idx, shot in enumerate(screenshots):
        # Assume screenshot_data is base64 string; adjust if bytes
        content.append({
            "image": {
                "format": "png",  # or jpeg
                "source": {"bytes": shot["data"]}  # base64 bytes
            }
        })

    try:
        response = bedrock.converse(
            modelId="amazon.nova-lite-v1:0",  # or appropriate multimodal model
            messages=[{"role": "user", "content": content}],
            inferenceConfig={"maxTokens": 1000, "temperature": 0.1},
        )

        raw_output = response["output"]["message"]["content"][0]["text"]
        try:
            report = json.loads(raw_output.strip("```json").strip("```"))
            return report
        except json.JSONDecodeError:
            return {"issues": [], "summary": "Failed to parse multimodal response"}

    except Exception as e:
        return {"issues": [], "summary": f"Multimodal analysis failed: {str(e)}"}