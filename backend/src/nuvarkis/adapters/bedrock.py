"""Explicit regional opt-in. No inference client during normal local analysis."""
from botocore.config import Config
from nuvarkis.application.assistant import Assistant

# Candidate IDs only. Availability and permissions require separate validation.
MODELS = {"amazon.nova-micro-v1:0", "amazon.nova-lite-v1:0"}


def configured(session, env, **kwargs):
    model = env.get("NUVARKIS_BEDROCK_MODEL")
    region = env.get("NUVARKIS_BEDROCK_REGION")
    if region != "us-east-2" or model not in MODELS:
        return None

    def select(prompt):
        client = session.client("bedrock-runtime", region_name=region, config=Config(
            connect_timeout=1, read_timeout=3, retries={"total_max_attempts": 1},
            ignore_configured_endpoint_urls=True))
        reply = client.converse(modelId=model, messages=[{
            "role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 128, "temperature": 0})
        message = reply["output"]["message"]
        block, = message["content"]
        if (reply["stopReason"] != "end_turn" or message["role"] != "assistant"
                or set(block) != {"text"}):
            raise ValueError
        return block["text"]

    return Assistant(select, **kwargs)
