import re
from app.models.finding import Finding
import html


def generate_finding_block(finding: Finding):
    # 各フィールドに対してコードブロックの変換を適用
    finding.severity_reason = convert_code_blocks(finding.severity_reason)
    finding.feasibility_reason = convert_code_blocks(finding.feasibility_reason)
    finding.description = convert_code_blocks(finding.description)
    finding.reproduction_steps = [
        convert_code_blocks(step) for step in finding.reproduction_steps
    ]
    finding.solutions = convert_code_blocks(finding.solutions)
    finding.other_remarks = convert_code_blocks(finding.other_remarks)
    finding.references = [convert_code_blocks(ref) for ref in finding.references]

    return finding


def convert_code_blocks(text):
    # 正規表現でコードブロックを探す
    text = text.replace('\r\n', '\n')
    code_block_pattern = re.compile(r'```([\w]*)\n([\s\S]*?)\n```', re.DOTALL)

    code_blocks = []

    def replace_code_block(match: re.Match):
        code_blocks.append(match[0])
        return f"[[CODE_BLOCK_{len(code_blocks) - 1}]]"

    # コードブロックをプレースホルダに変換
    text_without_code = code_block_pattern.sub(replace_code_block, text)

    # コードブロック以外の改行を <br /> に変換
    text_with_linebreaks = text_without_code.replace("\n", "<br />") # ここを修正

    # プレースホルダを元のコードブロックに置換
    for i, code_block in enumerate(code_blocks):
        text_with_linebreaks = text_with_linebreaks.replace(
            f"[[CODE_BLOCK_{i}]]", "\n" + code_block + "\n"
        )
        
    return text_with_linebreaks
