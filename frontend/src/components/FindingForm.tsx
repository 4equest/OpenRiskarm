import React, { useState, useEffect, useRef, useCallback } from 'react';
import { autoResize } from '../utils/helpers';
import useUnsavedChangesWarning from '../hooks/useUnsavedChangesWarning';
import Input from './Input';
import TextArea from './TextArea';
import Select from './Select';
import Button from './Button';

interface Location {
    method: string;
    url: string;
    parameter: string;
}

interface FindingFormData {
    title: string;
    severity: string;
    feasibility: string;
    severity_reason: string;
    feasibility_reason: string;
    locations: Location[];
    description: string;
    reproduction_steps: string[];
    solutions: string;
    other_remarks: string;
    references: string[];
    not_found: boolean;
}

interface Template {
    id: string;
    title: string;
    severity?: string;
    feasibility?: string;
    severity_reason?: string;
    feasibility_reason?: string;
    description?: string;
    solutions?: string;
    other_remarks?: string;
    reproduction_steps?: string[];
    locations?: Location[];
    references?: string[];
}

interface FindingFormProps {
    initialData?: FindingFormData;
    onSubmit: (data: FindingFormData) => void;
    isEditMode: boolean;
}

const FindingForm: React.FC<FindingFormProps> = ({ initialData, onSubmit, isEditMode }) => {
    const [formData, setFormData] = useState<FindingFormData>(initialData || {
        title: '',
        severity: '中',
        feasibility: '中',
        severity_reason: '',
        feasibility_reason: '',
        locations: [{ method: 'GET', url: '', parameter: '' }],
        description: '',
        reproduction_steps: [''],
        solutions: '',
        other_remarks: '',
        references: [''],
        not_found: false,
    });
    const [templates, setTemplates] = useState<Template[]>([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
    const formRef = useRef<HTMLFormElement>(null);
    // formDataの初期状態を保存。useStateの直後なので、編集・作成両モードの初期状態を正しく捉えられる
    const originalFormDataRef = useRef<string>(JSON.stringify(formData));

    const isDirty = React.useMemo(() => JSON.stringify(formData) !== originalFormDataRef.current, [formData]);
    useUnsavedChangesWarning(isDirty);


    useEffect(() => {
        // テンプレートリストの取得
        const fetchTemplates = async () => {
            try {
                const response = await fetch('/api/templates/', {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });
                if (!response.ok) {
                    throw new Error('テンプレートの取得に失敗しました。');
                }
                const data: Template[] = await response.json();
                setTemplates(data);
            } catch (err) {
                console.error('Error fetching templates:', err);
            }
        };
        fetchTemplates();
    }, []);

    useEffect(() => {
        // テキストエリアの自動リサイズを適用
        const textareas = formRef.current?.querySelectorAll('textarea');
        textareas?.forEach(textarea => {
            autoResize(textarea as HTMLTextAreaElement);
        });
    }, [formData]); // formDataが変更されたときにリサイズを再適用

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type, checked } = e.target as HTMLInputElement;
        setFormData(prevData => ({
            ...prevData,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleLocationChange = (index: number, field: keyof Location, value: string) => {
        const newLocations = [...formData.locations];
        newLocations[index] = { ...newLocations[index], [field]: value };
        setFormData(prevData => ({
            ...prevData,
            locations: newLocations,
        }));
    };

    const addLocationRow = () => {
        setFormData(prevData => ({
            ...prevData,
            locations: [...prevData.locations, { method: 'GET', url: '', parameter: '' }],
        }));
    };

    const removeLocationRow = (index: number) => {
        const newLocations = formData.locations.filter((_, i) => i !== index);
        setFormData(prevData => ({
            ...prevData,
            locations: newLocations,
        }));
    };

    const handleStepChange = (index: number, value: string) => {
        const newSteps = [...formData.reproduction_steps];
        newSteps[index] = value;
        setFormData(prevData => ({
            ...prevData,
            reproduction_steps: newSteps,
        }));
    };

    const addStepRow = (index?: number) => {
        const newSteps = [...formData.reproduction_steps];
        if (index !== undefined) {
            newSteps.splice(index + 1, 0, '');
        } else {
            newSteps.push('');
        }
        setFormData(prevData => ({
            ...prevData,
            reproduction_steps: newSteps,
        }));
    };

    const removeStepRow = (index: number) => {
        const newSteps = formData.reproduction_steps.filter((_, i) => i !== index);
        setFormData(prevData => ({
            ...prevData,
            reproduction_steps: newSteps,
        }));
    };

    const moveStep = (index: number, direction: 'up' | 'down') => {
        const newSteps = [...formData.reproduction_steps];
        if (direction === 'up' && index > 0) {
            [newSteps[index - 1], newSteps[index]] = [newSteps[index], newSteps[index - 1]];
        } else if (direction === 'down' && index < newSteps.length - 1) {
            [newSteps[index + 1], newSteps[index]] = [newSteps[index], newSteps[index + 1]];
        }
        setFormData(prevData => ({
            ...prevData,
            reproduction_steps: newSteps,
        }));
    };

    const handleReferenceChange = (index: number, value: string) => {
        const newReferences = [...formData.references];
        newReferences[index] = value;
        setFormData(prevData => ({
            ...prevData,
            references: newReferences,
        }));
    };

    const addReferenceRow = () => {
        setFormData(prevData => ({
            ...prevData,
            references: [...prevData.references, ''],
        }));
    };

    const removeReferenceRow = (index: number) => {
        const newReferences = formData.references.filter((_, i) => i !== index);
        setFormData(prevData => ({
            ...prevData,
            references: newReferences,
        }));
    };

    const insertTextAtCursor = (textarea: HTMLTextAreaElement, text: string) => {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentValue = textarea.value;
        const newValue = currentValue.substring(0, start) + text + currentValue.substring(end);

        // DOMを直接操作して、ユーザーに即座にフィードバックを表示
        textarea.value = newValue;
        textarea.selectionStart = textarea.selectionEnd = start + text.length;
        autoResize(textarea);

        const name = textarea.name;
        if (name.startsWith('reproduction_steps_')) {
            const index = parseInt(name.split('_')[2], 10);
            if (!isNaN(index)) {
                setFormData(prevData => {
                    const newSteps = [...prevData.reproduction_steps];
                    newSteps[index] = newValue;
                    return {
                        ...prevData,
                        reproduction_steps: newSteps,
                    };
                });
            }
        } else {
            // 通常のテキストエリアの更新
            setFormData(prevData => ({
                ...prevData,
                [name]: newValue,
            }));
        }
    };

    const uploadFile = async (file: File, textarea: HTMLTextAreaElement) => {
        const data = new FormData();
        data.append('file', file);

        try {
            const response = await fetch('/api/upload_image', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: data,
            });
            const result = await response.json();
            if (result.url) {
                const imgTag = `<img src="${result.url}" alt="uploaded image" style="max-width: 100%; height: auto;">`;
                insertTextAtCursor(textarea, imgTag);
            } else {
                console.error('Image upload failed:', result.error);
            }
        } catch (error) {
            console.error('Error uploading image:', error);
        }
    };

    const handlePaste = useCallback((event: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const textarea = event.target as HTMLTextAreaElement;
        const items = event.clipboardData?.items;

        if (items) {
            for (let i = 0; i < items.length; i++) {
                if (items[i].kind === 'file') {
                    const file = items[i].getAsFile();
                    if (file) {
                        uploadFile(file, textarea);
                        event.preventDefault();
                    }
                }
            }
        }
    }, []);

    const handleDrop = useCallback((event: React.DragEvent<HTMLTextAreaElement>) => {
        event.preventDefault();
        const textarea = event.target as HTMLTextAreaElement;
        textarea.classList.remove('highlight'); // ドロップ時にハイライトを削除

        if (event.dataTransfer.types.includes('Files')) {
            const files = event.dataTransfer.files;
            if (files.length > 0) {
                uploadFile(files[0], textarea);
            }
        }
    }, []);

    const handleDragOver = useCallback((event: React.DragEvent<HTMLTextAreaElement>) => {
        if (event.dataTransfer.types.includes('Files')) {
            event.preventDefault();
            const textarea = event.target as HTMLTextAreaElement;
            textarea.classList.add('highlight');
        }
    }, []);

    const handleDragLeave = useCallback((event: React.DragEvent<HTMLTextAreaElement>) => {
        const textarea = event.target as HTMLTextAreaElement;
        textarea.classList.remove('highlight');
    }, []);

    useEffect(() => {
        const textareas = formRef.current?.querySelectorAll('textarea');
        textareas?.forEach(textarea => {
            textarea.addEventListener('paste', handlePaste as any);
            textarea.addEventListener('drop', handleDrop as any);
            textarea.addEventListener('dragover', handleDragOver as any);
            textarea.addEventListener('dragleave', handleDragLeave as any);
        });

        return () => {
            textareas?.forEach(textarea => {
                textarea.removeEventListener('paste', handlePaste as any);
                textarea.removeEventListener('drop', handleDrop as any);
                textarea.removeEventListener('dragover', handleDragOver as any);
                textarea.removeEventListener('dragleave', handleDragLeave as any);
            });
        };
    }, [formData, handlePaste, handleDrop, handleDragOver, handleDragLeave]);


    const applyTemplate = async () => {
        if (!selectedTemplateId) {
            alert('テンプレートを選択してください');
            return;
        }

        try {
            const response = await fetch(`/api/templates/${selectedTemplateId}/json`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
            });
            if (!response.ok) {
                throw new Error('テンプレートの取得に失敗しました。');
            }
            const template: Template = await response.json();

            let shouldOverwrite = false;
            const filledFields: string[] = [];

            // Check if any of the current input fields are filled
            if (formData.severity_reason && formData.severity_reason.trim()) filledFields.push('被害設定理由');
            if (formData.feasibility_reason && formData.feasibility_reason.trim()) filledFields.push('実現度設定理由');
            if (formData.description && formData.description.trim()) filledFields.push('説明');
            if (formData.solutions && formData.solutions.trim()) filledFields.push('対策方法');
            if (formData.other_remarks && formData.other_remarks.trim()) filledFields.push('その他指摘事項');

            if (formData.reproduction_steps.some(step => step.trim())) filledFields.push('再現手順');
            if (formData.locations.some(loc => loc.url.trim())) filledFields.push('発生個所');
            if (formData.references.some(ref => ref.trim())) filledFields.push('参考文献');

            if (filledFields.length > 0) {
                const confirmMessage = `以下のフィールドに既にデータが含まれています: ${filledFields.join(', ')}。上書きしますか？`;
                shouldOverwrite = window.confirm(confirmMessage);
            }

            if (shouldOverwrite || filledFields.length === 0) {
                setFormData(prevData => ({
                    ...prevData,
                    title: template.title || prevData.title,
                    severity: template.severity || prevData.severity,
                    feasibility: template.feasibility || prevData.feasibility,
                    severity_reason: template.severity_reason || prevData.severity_reason,
                    feasibility_reason: template.feasibility_reason || prevData.feasibility_reason,
                    description: template.description || prevData.description,
                    solutions: template.solutions || prevData.solutions,
                    other_remarks: template.other_remarks || prevData.other_remarks,
                    reproduction_steps: template.reproduction_steps && template.reproduction_steps.length > 0 && template.reproduction_steps[0] !== '' ? template.reproduction_steps : prevData.reproduction_steps,
                    locations: template.locations && template.locations.length > 0 ? template.locations : prevData.locations,
                    references: template.references && template.references.length > 0 ? template.references : prevData.references,
                }));
            }
        } catch (error) {
            console.error('Error applying template:', error);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(formData);
    };

    const riskLevels = ['重大', '高', '中', '低', 'その他'];
    const feasibilityOptions = ['高', '中', '低', '不可'];
    const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'TRACE', 'CONNECT', 'その他'];

    return (
        <form ref={formRef} onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
            <div className="mb-4">
                <label htmlFor="title" className="block text-sm font-medium text-light-text mb-2">タイトル</label>
                <Input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="mb-4">
                <label htmlFor="template-select" className="block text-sm font-medium text-light-text mb-2">テンプレートから挿入</label>
                <div className="flex w-full">
                    <Select
                        id="template-select"
                        options={templates.map(t => ({ value: t.id, label: t.title }))}
                        value={selectedTemplateId}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        selectClassName="w-full"
                    />
                    <Button type="button" variant="primary" size="medium" className="ml-2" onClick={applyTemplate}>挿入</Button>
                </div>
            </div>

            <div className="mb-4">
                <label htmlFor="severity" className="block text-sm font-medium text-light-text mb-2">被害度</label>
                <Select
                    id="severity"
                    name="severity"
                    options={riskLevels.map(option => ({ value: option, label: option }))}
                    value={formData.severity}
                    onChange={handleChange}
                />
            </div>

            <div className="mb-4">
                <label htmlFor="feasibility" className="block text-sm font-medium text-light-text mb-2">実現度</label>
                <Select
                    id="feasibility"
                    name="feasibility"
                    options={feasibilityOptions.map(option => ({ value: option, label: option }))}
                    value={formData.feasibility}
                    onChange={handleChange}
                />
            </div>

            <div className="mb-4">
                <label htmlFor="severity_reason" className="block text-sm font-medium text-light-text mb-2">被害設定理由</label>
                <TextArea
                    id="severity_reason"
                    name="severity_reason"
                    value={formData.severity_reason}
                    onChange={handleChange}
                />
            </div>

            <div className="mb-4">
                <label htmlFor="feasibility_reason" className="block text-sm font-medium text-light-text mb-2">実現度設定理由</label>
                <TextArea
                    id="feasibility_reason"
                    name="feasibility_reason"
                    value={formData.feasibility_reason}
                    onChange={handleChange}
                />
            </div>

            <div className="mb-4">
                <label className="block text-sm font-medium text-light-text mb-2">発生個所</label>
                <div id="locations-container">
                    {formData.locations.map((location, index) => (
                        <div key={index} className="flex mb-2 items-center">
                            <Select
                                name={`location_method_${index}`}
                                options={httpMethods.map(option => ({ value: option, label: option }))}
                                value={location.method}
                                onChange={(e) => handleLocationChange(index, 'method', e.target.value)}
                                selectClassName="w-auto"
                            />
                            <Input
                                type="text"
                                name={`location_url_${index}`}
                                className="ml-2 flex-1"
                                placeholder="URL"
                                value={location.url}
                                onChange={(e) => handleLocationChange(index, 'url', e.target.value)}
                            />
                            <Input
                                type="text"
                                name={`location_param_${index}`}
                                className="ml-2 flex-1"
                                placeholder="Parameter"
                                value={location.parameter}
                                onChange={(e) => handleLocationChange(index, 'parameter', e.target.value)}
                            />
                            <Button type="button" variant="danger" outline size="small" className="ml-2" onClick={() => removeLocationRow(index)}>削除</Button>
                        </div>
                    ))}
                </div>
                <Button type="button" variant="primary" size="medium" className="mt-2" onClick={addLocationRow}>発生個所を追加</Button>
            </div>

            <div className="mb-4">
                <label htmlFor="description" className="block text-sm font-medium text-light-text mb-2">説明</label>
                <TextArea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                ></TextArea>
            </div>

            <div className="mb-4">
                <label className="block text-sm font-medium text-light-text mb-2">再現手順</label>
                <div id="steps-container">
                    {formData.reproduction_steps.map((step, index) => (
                        <div key={index} className="flex mb-2 step-row items-center">
                            <div className="mr-4 flex flex-col space-y-1">
                                <Button type="button" size="small" onClick={() => moveStep(index, 'up')}>&#8593;</Button>
                                <Button type="button" size="small" onClick={() => moveStep(index, 'down')}>&#8595;</Button>
                            </div>
                            <TextArea
                                name={`reproduction_steps_${index}`}
                                placeholder="再現手順"
                                value={step}
                                onChange={(e) => handleStepChange(index, e.target.value)}
                                className="flex-1"
                            ></TextArea>
                            <Button type="button" variant="primary" size="small" className="ml-2" onClick={() => addStepRow(index)}>追加</Button>
                            <Button type="button" variant="danger" outline size="small" className="ml-2" onClick={() => removeStepRow(index)}>削除</Button>
                        </div>
                    ))}
                </div>
                <Button type="button" variant="primary" size="medium" className="mt-2" onClick={() => addStepRow()}>再現手順を追加</Button>
            </div>

            <div className="mb-4">
                <label htmlFor="solutions" className="block text-sm font-medium text-light-text mb-2">対策方法</label>
                <TextArea
                    id="solutions"
                    name="solutions"
                    value={formData.solutions}
                    onChange={handleChange}
                ></TextArea>
            </div>

            <div className="mb-4">
                <label htmlFor="other_remarks" className="block text-sm font-medium text-light-text mb-2">その他指摘事項</label>
                <TextArea
                    id="other_remarks"
                    name="other_remarks"
                    value={formData.other_remarks}
                    onChange={handleChange}
                ></TextArea>
            </div>

            <div className="mb-4">
                <label className="block text-sm font-medium text-light-text mb-2">参考文献</label>
                <div id="references-container">
                    {formData.references.map((reference, index) => (
                        <div key={index} className="flex mb-2 items-center">
                            <TextArea
                                name={`reference_${index}`}
                                className="flex-1"
                                placeholder="参考文献"
                                value={reference}
                                onChange={(e) => handleReferenceChange(index, e.target.value)}
                            ></TextArea>
                            <Button type="button" variant="danger" outline size="small" className="ml-2" onClick={() => removeReferenceRow(index)}>削除</Button>
                        </div>
                    ))}
                </div>
                <Button type="button" variant="primary" size="medium" className="mt-2" onClick={addReferenceRow}>参考文献を追加</Button>
            </div>

            <div className="flex justify-between items-center">
                <div className="flex items-center">
                    <input
                        type="checkbox"
                        id="not-found"
                        name="not_found"
                        className="mr-2"
                        checked={formData.not_found}
                        onChange={handleChange}
                    />
                    <label htmlFor="not-found" className="text-sm text-medium-text">発見されなかった脆弱性として扱う(一部項目は無視されます)</label>
                </div>

                <div className="flex justify-end">
                    <Button type="submit" variant="primary" size="medium">
                        {isEditMode ? '保存' : '追加'}
                    </Button>
                </div>
            </div>
        </form>
    );
};

export default FindingForm;
