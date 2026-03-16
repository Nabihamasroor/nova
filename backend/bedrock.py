import json
import os
import time
import logging
from typing import List, Dict, Any
import boto3
from botocore.exceptions import ClientError

# Setup logging (replace with your preferred logger in production)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def get_bedrock_client() -> boto3.client:
    """
    Create a Bedrock Runtime client.
    Uses environment variables for credentials and region.
    """
    return boto3.client(
        service_name="bedrock-runtime",
        region_name=os.getenv("AWS_DEFAULT_REGION", "eu-north-1"),
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
    )


def parse_scenario_to_commands(scenario: str, max_retries: int = 2) -> List[Dict[str, Any]]:
    """
    Parse a natural-language test scenario into structured commands for Nova Act.
    
    Uses Bedrock Converse API + strict prompt to ensure valid, non-empty verify targets.
    Returns empty list on total failure (caller should handle gracefully).
    """
    bedrock = get_bedrock_client()

    prompt = f"""You are a very strict test command generator for browser automation.
Your ONLY output must be a valid JSON array of objects. Nothing else — no text, no markdown, no explanations, no code fences.

Test Scenario:
{scenario}

Allowed actions (only these exact names):
- navigate
- type
- click
- verify_text_visible
- verify_element_count
- verify_condition
- screenshot

MANDATORY RULES — violate ANY and you MUST return empty array []:
1. EVERY verify_* action MUST include AT LEAST ONE of these NON-EMPTY fields:
   - "text": exact visible string (never empty string '', null, or placeholder)
   - "selector": valid CSS selector or XPath (e.g. "input#email", ".btn-primary")
   - "condition": clear descriptive string (e.g. "login form is visible", "error message displayed")
   - "expected": number or simple value (e.g. 4, "exactly 2", "greater than 0")
2. NEVER generate a verify command where ALL target fields are missing, empty, or invalid.
3. If the scenario does NOT explicitly require verification → DO NOT add ANY verify actions.
4. Only infer targets from EXPLICIT content in the scenario — never hallucinate or assume text/selectors.
5. For "navigate": ALWAYS include "url" if mentioned or clearly inferable.
6. Keep "description" field very short (max 12 words).
7. Output ONLY a JSON array. Example structure:
[
  {{"action": "navigate", "url": "https://example.com", "description": "Open homepage"}},
  {{"action": "verify_text_visible", "text": "Welcome", "description": "Check greeting"}}
]

Few-shot examples (follow structure only — do NOT copy values):

Scenario: "Go to google.com and take screenshot"
Output:
[{{"action": "navigate", "url": "https://google.com", "description": "Go to Google"}}, {{"action": "screenshot", "description": "Capture homepage"}}]

Scenario: "Navigate to login, enter email, submit, verify dashboard"
Output:
[{{"action": "navigate", "url": "https://example.com/login", "description": "Go to login page"}}, {{"action": "type", "selector": "input[name=email]", "value": "test@example.com", "description": "Enter email"}}, {{"action": "click", "selector": "button[type=submit]", "description": "Submit form"}}, {{"action": "verify_text_visible", "text": "Dashboard", "description": "Confirm dashboard loaded"}}]

Now generate the command array for the given scenario. Return [] if you cannot follow all rules perfectly."""

    for attempt in range(max_retries + 1):
        try:
            response = bedrock.converse(
                modelId="amazon.nova-lite-v1:0",
                messages=[{"role": "user", "content": [{"text": prompt}]}],
                inferenceConfig={
                    "maxTokens": 1500,
                    "temperature": 0.0,   # maximum determinism
                    "topP": 0.95,
                },
            )

            # Converse response structure
            content_list = response.get("output", {}).get("message", {}).get("content", [])

            if not content_list:
                logger.warning(f"Empty content from Converse API (attempt {attempt + 1})")
                continue

            raw_text = content_list[0].get("text", "[]")
            # Clean common markdown/code fence artifacts
            cleaned = raw_text.strip().removeprefix("```json").removesuffix("```").strip()

            try:
                commands = json.loads(cleaned)
                if not isinstance(commands, list):
                    raise ValueError("Parsed output is not a list")
            except (json.JSONDecodeError, ValueError) as parse_err:
                logger.error(f"JSON parse failed (attempt {attempt + 1}): {parse_err} - raw: {cleaned[:300]}...")
                continue

            # Post-processing: remove/fix invalid verify commands
            fixed_commands = []
            for cmd in commands:
                action = str(cmd.get("action", "")).lower()
                if "verify" in action:
                    targets = ["text", "selector", "condition", "expected"]
                    has_valid_target = any(
                        cmd.get(k) is not None and cmd.get(k) != "" and cmd.get(k) != []
                        for k in targets
                    )
                    if not has_valid_target:
                        logger.warning(f"Skipping invalid verify command: {cmd}")
                        continue
                    # Remove empty string values
                    for key in ["text", "condition"]:
                        if cmd.get(key) == "":
                            cmd.pop(key, None)
                fixed_commands.append(cmd)

            logger.info(f"Successfully parsed {len(fixed_commands)} commands")
            return fixed_commands

        except ClientError as e:
            error_code = e.response.get("Error", {}).get("Code", "Unknown")
            logger.error(f"Bedrock ClientError (attempt {attempt + 1}): {error_code} - {e}")
            if attempt < max_retries:
                time.sleep(1.5 * (attempt + 1))  # light backoff
                continue
            logger.critical("Max retries exceeded for Bedrock call")
            break

        except Exception as e:
            logger.exception(f"Unexpected error during parsing (attempt {attempt + 1}): {e}")
            if attempt < max_retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            break

    logger.error("All attempts failed — returning empty command list")
    return []