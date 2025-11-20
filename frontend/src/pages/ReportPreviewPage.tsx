import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import FindingReportBlock from '../components/FindingReportBlock';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';

interface Location {
    method: string;
    url: string;
    parameter: string;
}

interface Domain {
    id: string;
    name: string;
}

interface Finding {
    id: string;
    title: string;
    risk_level: string;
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
    domain: Domain;
}

const ReportPreviewPage: React.FC = () => {
    const { findingId } = useParams<{ findingId: string }>();
    const [finding, setFinding] = useState<Finding | null>(null);

    const fetchFindingReportData = useCallback(async (token: string) => {
        if (!findingId) {
            throw new Error('ファインディングIDが指定されていません。');
        }
        const response = await fetch(`/api/reports/finding/${findingId}/`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('ファインディングレポートデータの取得に失敗しました。');
        }
        const data = await response.json();
        return data.finding; // APIから返されるfindingオブジェクトを直接返す
    }, [findingId]); // findingIdを依存配列に追加

    const { data: fetchedFinding, loading, error: apiError } = useApiData<Finding>({
        fetchFunction: fetchFindingReportData,
        dependencies: [findingId],
        skip: !findingId,
    });

    useEffect(() => {
        if (fetchedFinding) {
            setFinding(fetchedFinding);
        }
    }, [fetchedFinding]);

    if (loading) {
        return <LoadingSpinner />;
    }

    if (apiError) {
        return <ErrorMessage message={apiError} />;
    }

    if (!finding) {
        return <div className="flex items-center justify-center h-screen">ファインディングデータが見つかりません。</div>;
    }

    return (
        <table className="m-0 p-0">
            <thead>
                <tr>
                    <td>
                        <img className="header-icon" alt="" src="/public/images/header.svg" />
                    </td>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>
                        <FindingReportBlock key={finding.id} finding={finding} index={0} />
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default ReportPreviewPage;
