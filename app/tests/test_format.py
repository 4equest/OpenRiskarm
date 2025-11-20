import pytest
from app.utils.format import parse_csv_to_json

def test_parse_csv_to_json_no_name():
    """
    nameフィールドがない場合にValueErrorが発生するかテストする。
    """
    csv_data = 'description,url\n"Desc","http://example.com"'
    with pytest.raises(ValueError, match="CSVデータに'name'がありません"):
        parse_csv_to_json(csv_data)

def test_parse_csv_to_json_invalid_date():
    """
    不正な日付フォーマットの場合にValueErrorが発生するかテストする。
    """
    csv_data = 'name,start_date\n"Test","2024/01/01"'
    with pytest.raises(ValueError, match="CSVデータの'start_date'が無効です"):
        parse_csv_to_json(csv_data)

def test_parse_csv_to_json_invalid_json():
    """
    survey_itemsが不正なJSON形式の場合にValueErrorが発生するかテストする。
    """
    csv_data = 'name,survey_items\n"Test","[\'XSS\', \'SQLi\']"' # シングルクォートは無効
    with pytest.raises(ValueError, match="CSVデータの'survey_items'が不正なJSON形式です"):
        parse_csv_to_json(csv_data)

def test_parse_csv_to_json_empty_data():
    """
    CSVデータが空の場合に空のリストが返るかテストする。
    """
    assert parse_csv_to_json("") == []

def test_parse_csv_to_json_header_only():
    """
    ヘッダーのみのCSVデータの場合に空のリストが返るかテストする。
    """
    csv_data = 'name,description'
    assert parse_csv_to_json(csv_data) == []