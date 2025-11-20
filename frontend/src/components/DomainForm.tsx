import React, { useState, useEffect, useRef, useMemo } from 'react';
import { autoResize } from '../utils/helpers';
import useUnsavedChangesWarning from '../hooks/useUnsavedChangesWarning';
import Input from './Input';
import TextArea from './TextArea';
import Button from './Button';

interface DomainFormData {
    name: string;
    description: string;
    url: string;
    start_date: string;
    end_date: string;
    survey_items: string[];
}

interface DomainFormProps {
    initialData?: DomainFormData;
    onSubmit: (data: DomainFormData) => void;
    isEditMode: boolean;
}

const DomainForm: React.FC<DomainFormProps> = ({ initialData, onSubmit, isEditMode }) => {
    const [formData, setFormData] = useState<DomainFormData>(initialData || (() => {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const formattedDate = `${year}-${month}-${day}`;
        return {
            name: '',
            description: '',
            url: '',
            start_date: formattedDate,
            end_date: formattedDate,
            survey_items: [''],
        };
    })());

    // formDataの初期状態を保存。useStateの直後なので、編集・作成両モードの初期状態を正しく捉えられる
    const originalFormDataRef = useRef<string>(JSON.stringify(formData));
    const isDirty = useMemo(() => JSON.stringify(formData) !== originalFormDataRef.current, [formData]);
    useUnsavedChangesWarning(isDirty);

    useEffect(() => {
        // テキストエリアの自動リサイズを適用
        const textareas = document.querySelectorAll('textarea');
        textareas.forEach(textarea => {
            autoResize(textarea as HTMLTextAreaElement);
        });
    }, [formData.description]); // descriptionが変更されたときにリサイズを再適用

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prevData => ({
            ...prevData,
            [name]: value,
        }));
    };

    const handleSurveyItemChange = (index: number, value: string) => {
        const newSurveyItems = [...formData.survey_items];
        newSurveyItems[index] = value;
        setFormData(prevData => ({
            ...prevData,
            survey_items: newSurveyItems,
        }));
    };

    const addSurveyItem = () => {
        setFormData(prevData => ({
            ...prevData,
            survey_items: [...prevData.survey_items, ''],
        }));
    };

    const removeSurveyItem = (index: number) => {
        const newSurveyItems = formData.survey_items.filter((_, i) => i !== index);
        setFormData(prevData => ({
            ...prevData,
            survey_items: newSurveyItems,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
            <Input
                label="ドメイン名称"
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
            />

            <TextArea
                label="説明"
                id="description"
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
            />

            <Input
                label="URL"
                type="text"
                id="url"
                name="url"
                value={formData.url}
                onChange={handleChange}
                required
            />
            <Input
                label="開始日"
                type="date"
                name="start_date"
                id="start_date"
                value={formData.start_date}
                onChange={handleChange}
                required
            />
            <Input
                label="終了日"
                type="date"
                name="end_date"
                id="end_date"
                value={formData.end_date}
                onChange={handleChange}
                required
            />

            <div className="mb-4">
                <label className="block text-sm font-medium text-light-text mb-2">検査実施項目</label>
                <div id="survey-items-container">
                    {formData.survey_items.map((item, index) => (
                        <div key={index} className="flex mb-2">
                            <Input
                                type="text"
                                name={`survey_items[${index}]`}
                                placeholder="実施項目"
                                value={item}
                                onChange={(e) => handleSurveyItemChange(index, e.target.value)}
                                className="mb-0" // Inputコンポーネントのmb-4を上書き
                            />
                            <Button
                                type="button"
                                variant="danger"
                                outline
                                size="small"
                                className="ml-2"
                                onClick={() => removeSurveyItem(index)}
                            >
                                削除
                            </Button>
                        </div>
                    ))}
                </div>
                <Button type="button" variant="primary" size="medium" className="mt-2" onClick={addSurveyItem}>項目を追加</Button>
            </div>
            <Button type="submit" variant="primary" size="medium">
                {isEditMode ? '保存' : '追加'}
            </Button>
        </form>
    );
};

export default DomainForm;
