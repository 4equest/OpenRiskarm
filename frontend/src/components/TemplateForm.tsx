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

interface TemplateFormData {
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

interface TemplateFormProps {
    initialData?: TemplateFormData;
    onSubmit: (data: TemplateFormData) => void;
    isEditMode: boolean;
}

const TemplateForm: React.FC<TemplateFormProps> = ({ initialData, onSubmit, isEditMode }) => {
    const [formData, setFormData] = useState<TemplateFormData>(initialData || {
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
    const formRef = useRef<HTMLFormElement>(null);
    // formDataの初期状態を保存。useStateの直後なので、編集・作成両モードの初期状態を正しく捉えられる
    const originalFormDataRef = useRef<string>(JSON.stringify(formData));

    const isDirty = React.useMemo(() => JSON.stringify(formData) !== originalFormDataRef.current, [formData]);
    useUnsavedChangesWarning(isDirty);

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
        textarea.value = textarea.value.substring(0, start) + text + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + text.length;
        // Reactの状態も更新
        const name = textarea.name;
        setFormData(prevData => ({
            ...prevData,
            [name]: textarea.value,
        }));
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(formData);
    };

    const riskLevels = ['重大', '高', '中', '低', 'その他'];
    const feasibilityOptions = ['高', '中', '低', '不可'];
    const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'TRACE', 'CONNECT', 'その他'];

    return (
        <form ref={formRef} onSubmit={handleSubmit} className="bg-dark-card p-6 rounded-lg shadow-md border border-dark-border backdrop-filter backdrop-blur-sm">
            <Input
                label="タイトル"
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
            />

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

            <TextArea
                label="被害設定理由"
                id="severity_reason"
                name="severity_reason"
                value={formData.severity_reason}
                onChange={handleChange}
            />

            <TextArea
                label="実現度設定理由"
                id="feasibility_reason"
                name="feasibility_reason"
                value={formData.feasibility_reason}
                onChange={handleChange}
            />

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

            <TextArea
                label="説明"
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
            />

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
                                onPaste={handlePaste}
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                            />
                            <Button type="button" variant="primary" size="small" className="ml-2" onClick={() => addStepRow(index)}>追加</Button>
                            <Button type="button" variant="danger" outline size="small" className="ml-2" onClick={() => removeStepRow(index)}>削除</Button>
                        </div>
                    ))}
                </div>
                <Button type="button" variant="primary" size="medium" className="mt-2" onClick={() => addStepRow()}>再現手順を追加</Button>
            </div>

            <TextArea
                label="対策方法"
                id="solutions"
                name="solutions"
                value={formData.solutions}
                onChange={handleChange}
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
            />

            <TextArea
                label="その他指摘事項"
                id="other_remarks"
                name="other_remarks"
                value={formData.other_remarks}
                onChange={handleChange}
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
            />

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
                                onPaste={handlePaste}
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                            />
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

export default TemplateForm;
