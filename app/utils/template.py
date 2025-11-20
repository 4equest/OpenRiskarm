import re


def sanitize_template_string(template_str: str) -> str:
    # Disallow certain tags like 'for' or 'include'
    if re.search(r"{%[^%]*%}", template_str):
        raise ValueError("Invalid template syntax")
    return template_str
