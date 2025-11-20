import type { Finding } from './Finding';

export interface Domain {
    id: number;
    name: string;
    description: string;
    url: string;
    start_date: string;
    end_date: string;
    survey_items: string[];
    findings_count?: number; // Make optional as it may not always be present
    findings?: Finding[]; // Add the findings array
    deleted: boolean;
    deleted_at: string | null;
}
