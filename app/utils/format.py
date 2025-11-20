import csv
import re
import json # jsonをインポート

from datetime import datetime

def parse_csv_to_json(csv_data):
    lines = csv_data.splitlines()
    if not lines:
        return []

    # ヘッダーからフィールド名を動的に取得
    reader = csv.reader(lines)
    header = next(reader)
    
    domains = []
    for i, row_values in enumerate(reader, 2): # Start enumeration from 2 for user-friendly error messages
        row = dict(zip(header, row_values))

        # 必須フィールドのチェック
        if "name" not in row or not row["name"]:
            raise ValueError(f"CSVデータに'name'がありません。行: {i}")

        # 日付のパースとバリデーション
        start_date = None
        if "start_date" in row and row["start_date"]:
            try:
                start_date = datetime.strptime(row["start_date"], "%Y-%m-%d")
            except ValueError:
                raise ValueError(f"CSVデータの'start_date'が無効です。行: {i+1}, 値: {row['start_date']}")

        end_date = None
        if "end_date" in row and row["end_date"]:
            try:
                end_date = datetime.strptime(row["end_date"], "%Y-%m-%d")
            except ValueError:
                raise ValueError(f"CSVデータの'end_date'が無効です。行: {i+1}, 値: {row['end_date']}")

        # survey_itemsのJSONパース
        survey_items = []
        if "survey_items" in row and row["survey_items"]:
            try:
                # Remove leading/trailing quotes that csv module might add
                survey_items = json.loads(row["survey_items"])
            except json.JSONDecodeError:
                raise ValueError(f"CSVデータの'survey_items'が不正なJSON形式です。行: {i+1}, 値: {row['survey_items']}")

        domains.append({
            "name": row["name"],
            "description": row.get("description", ""),
            "url": row.get("url", ""),
            "start_date": start_date.strftime("%Y-%m-%d") if start_date else None,
            "end_date": end_date.strftime("%Y-%m-%d") if end_date else None,
            "survey_items": survey_items,
        })
    return domains
