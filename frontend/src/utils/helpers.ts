import { useEffect } from 'react';

export const autoResize = (textarea: HTMLTextAreaElement) => {
    // Reset the height to auto to calculate the proper scrollHeight
    textarea.style.height = 'auto';

    // Calculate the height of the content
    let newHeight = textarea.scrollHeight;

    // Set the textarea height to the scrollHeight
    textarea.style.height = `${newHeight}px`;

    // Optionally, you can set a maximum height if needed
    const maxHeight = 500; // max height in pixels
    if (newHeight > maxHeight) {
        textarea.style.height = `${maxHeight}px`;
        textarea.style.overflowY = 'scroll'; // Add scroll if max height is reached
    } else {
        textarea.style.overflowY = 'hidden'; // Hide the scrollbar when below the limit
    }
};

export const useAutoResizeTextarea = () => {
    useEffect(() => {
        const applyAutoResizeToAllTextareas = () => {
            const textareas = document.querySelectorAll('textarea');
            textareas.forEach(textarea => {
                const handleInput = () => autoResize(textarea);
                textarea.addEventListener('input', handleInput);
                autoResize(textarea); // Adjust height on page load if textareas already have content
                return () => textarea.removeEventListener('input', handleInput);
            });
        };

        applyAutoResizeToAllTextareas();
        const observer = new MutationObserver(applyAutoResizeToAllTextareas);
        observer.observe(document.body, { childList: true, subtree: true });

        return () => observer.disconnect();
    }, []);
};

export const confirmDelete = (message: string = "削除を続行するには「はい」と入力してください"): boolean => {
    return prompt(message) === "はい";
};
