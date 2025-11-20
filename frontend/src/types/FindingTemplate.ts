export interface FindingTemplate {
  id: number;
  title: string;
  severity: "緊急" | "高" | "中" | "低" | "その他";
  feasibility: "容易" | "中" | "困難" | "不可";
  severity_reason: string;
  feasibility_reason: string;
  locations: string[];
  description: string;
  reproduction_steps: string[];
  solutions: string;
  other_remarks: string;
  references: string[];
  not_found: boolean;
}
