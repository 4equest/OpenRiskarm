import type { Domain } from './Domain';
import type { User } from './User';

export interface Finding {
    id: number;
    title: string;
    assigned_user_id: number | null;
    reviewer_user_id: number | null;
    status: 'NOT_STARTED' | 'WIP' | 'COMPLETED' | 'REVIEWED';
    not_found: boolean;
    severity: string;
    feasibility: string;
    severity_reason: string;
    feasibility_reason: string;
    locations: { method: string; url: string; parameter: string }[];
    description: string;
    reproduction_steps: string[];
    solutions: string;
    other_remarks: string;
    references: string[];
    domain_id: number | null;
    risk_level: string;
    deleted: boolean;
    deleted_at: string | null;
    domain?: Domain; // Optional, to prevent circular dependency issues
    assigned_user?: User;
    reviewer_user?: User;
}
