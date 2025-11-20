import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import FindingReportBlock from '../components/FindingReportBlock';
// import { useAuth } from '../utils/auth.tsx';
import { useApiData } from '../hooks/useApiData.ts';
import LoadingSpinner from '../components/LoadingSpinner.tsx';

interface Domain {
    id: string;
    name: string;
    url: string;
    start_date: string;
    end_date: string;
    survey_items: string[];
}

interface Location {
    method: string;
    url: string;
    parameter: string;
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
}

interface FullReportData {
    domain: Domain;
    findings: Finding[]; // finding_blocksとfinding_not_found_blocksを統合
    settings: any; // settingsを追加
}

const FullReportPreviewPage: React.FC = () => {
    const { domainId } = useParams<{ domainId: string }>();
    const [reportData, setReportData] = useState<FullReportData | null>(null);
    // const { isAdmin, currentUserId, logout } = useAuth();

    const fetchFullReportData = useCallback(async (token: string) => {
        const response = await fetch(`/api/reports/domain/${domainId}/`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });
        if (!response.ok) {
            throw new Error('フルレポートデータの取得に失敗しました。');
        }
        return await response.json();
    }, [domainId]); // domainIdを依存配列に追加

    const { data: fetchedReportData, loading } = useApiData<FullReportData>({
        fetchFunction: fetchFullReportData,
        dependencies: [domainId],
    });

    useEffect(() => {
        if (fetchedReportData) {
            setReportData(fetchedReportData);
        }
    }, [fetchedReportData]);


    if (loading) {
        return <LoadingSpinner />;
    }

    if (!reportData) {
        return <div className="flex items-center justify-center h-screen">レポートデータが見つかりません。</div>;
    }

    const { domain, findings, settings } = reportData;

    const finding_blocks = findings.filter(f => !f.not_found);
    const finding_not_found_blocks = findings.filter(f => f.not_found);

    const formatJapaneseDate = (dateString: string) => {
        const date = new Date(dateString);
        return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
    };


    return (
        <table>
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
                        <div className="hyoshi-hyoshi">
                            <div className="content-hyoshi">
                                <div className="vuln-title-wrapper-hyoshi">
                                    <b className="vuln-title-hyoshi">
                                        <span className="vuln-title-txt-hyoshi">
                                            <div className="not-url-hyoshi">{domain.name}</div>
                                            <div className="not-url-hyoshi">診断報告書</div>
                                        </span>
                                    </b>
                                </div>
                                <div className="shindan-kikan-hyoshi">
                                    <div className="title-hyoshi">診断期間</div>
                                    <div className="content1-hyoshi">{formatJapaneseDate(domain.start_date)} 〜 {formatJapaneseDate(domain.end_date)}</div>
                                </div>
                                <div className="target-name-hyoshi">
                                    <div className="title-hyoshi">診断対象</div>
                                </div>
                                <div className="sindantaisho-table-hyoshi">
                                    <div className="row-hyoshi">
                                        <div className="cell-hyoshi">
                                            <div className="content2-hyoshi">
                                                <b className="text-hyoshi">名称</b>
                                            </div>
                                        </div>
                                        <div className="cell1-hyoshi">
                                            <div className="content2-hyoshi">
                                                <b className="text-hyoshi">起点となるURL</b>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row1-hyoshi">
                                        <div className="cell2-hyoshi">
                                            <div className="content2-hyoshi">
                                                <div className="text2-hyoshi">{domain.name}</div>
                                            </div>
                                        </div>
                                        <div className="cell3-hyoshi">
                                            <div className="content2-hyoshi">
                                                <div className="text2-hyoshi">{domain.url}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="jissi-koumoku-hyoshi">
                                    <div className="title-hyoshi">検査実施項目</div>
                                    <div className="content1-hyoshi">
                                        <ol className="xss-sql-csrf-hyoshi">
                                            {domain.survey_items.map((item, index) => (
                                                <li className="xss-hyoshi" key={index}>{item}</li>
                                            ))}
                                        </ol>
                                    </div>
                                </div>
                                <div className="shindan-kikan-hyoshi">
                                    <div className="title-hyoshi">最も深刻な脆弱性の危険度</div>
                                    <div className="vulnmatrixcell-hyoshi">
                                            <b className="text4-hyoshi colorize-risk" data-value={finding_blocks.length > 0 ? finding_blocks[0].risk_level : (settings?.not_found_prefix || 'その他')}>
                                                {finding_blocks.length > 0 ? finding_blocks[0].risk_level : (settings?.not_found_prefix || 'その他')}
                                                </b>
                                    </div>
                                </div>
                                <div className="shinkoku-hyokakijyun-hyoshi">
                                    <div className="title-hyoshi">評価基準</div>
                                </div>
                                <div className="hyokakijyun-table-hyoshi">
                                    <div className="hyokakijyun-table-in-hyoshi">
                                        <div className="row-hyoshi">
                                            <div className="cell4-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <b className="text-hyoshi">危険度</b>
                                                </div>
                                            </div>
                                            <div className="cell1-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <b className="text-hyoshi">概要</b>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="row3-hyoshi">
                                            <div className="cell6-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <b className="text-hyoshi">緊急</b>
                                                </div>
                                            </div>
                                            <div className="cell7-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <div className="text2-hyoshi">緊急性のある脆弱性が存在しているため、早急な修正が必要な状態</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="row3-hyoshi">
                                            <div className="cell8-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <b className="text-hyoshi">高</b>
                                                </div>
                                            </div>
                                            <div className="cell7-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <div className="text2-hyoshi">危険度高の脆弱性が存在しているため、早期の修正が必要な状態</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="row3-hyoshi">
                                            <div className="cell10-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <b className="text-hyoshi">中</b>
                                                </div>
                                            </div>
                                            <div className="cell7-hyoshi">
                                                <div className="content2-hyoshi">
                                                    <div className="text2-hyoshi">危険度中の脆弱性が存在しているため、修正が必要な状態</div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="row3-hyoshi">
                                                    <div className="cell12-hyoshi">
                                                        <div className="content2-hyoshi">
                                                            <b className="text-hyoshi">低</b>
                                                        </div>
                                                    </div>
                                                    <div className="cell7-hyoshi">
                                                        <div className="content2-hyoshi">
                                                            <div className="text2-hyoshi">危険度低の脆弱性が存在しているため、将来的な修正が望ましい状態</div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="row3-hyoshi">
                                                    <div className="cell14-hyoshi">
                                                        <div className="content2-hyoshi">
                                                            <b className="text-hyoshi">その他</b>
                                                        </div>
                                                    </div>
                                                    <div className="cell7-hyoshi">
                                                        <div className="content2-hyoshi">
                                                            <div className="text2-hyoshi">現在脆弱性はないが、修正が望ましい項目が存在する状態</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        {finding_blocks.length > 0 && (
                                            <div className="detected-vulnerabilities-hyoshi avoid-break">
                                                <div className="shinkoku-hyokakijyun-hyoshi">
                                                    <div className="title-hyoshi">検出された脆弱性一覧</div>
                                                </div>
                                                <div className="hyokakijyun-table-hyoshi">
                                                    <div className="hyokakijyun-table-in-hyoshi">
                                                        <div className="row-hyoshi">
                                                            <div className="cell16-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">番号</b>
                                                                </div>
                                                            </div>
                                                            <div className="cell17-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">危険度</b>
                                                                </div>
                                                            </div>
                                                            <div className="cell17-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">被害度</b>
                                                                </div>
                                                            </div>
                                                            <div className="cell17-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">実現度</b>
                                                                </div>
                                                            </div>
                                                            <div className="cell1-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">脆弱性内容</b>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {finding_blocks.map((finding, index) => (
                                                            <div className="row9-hyoshi" key={finding.id}>
                                                                <div className="cell21-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <b className="text-hyoshi">{index + 1}</b>
                                                                    </div>
                                                                </div>
                                                                <div className="cell22-hyoshi colorize-risk" data-value={finding.risk_level}>
                                                                    <div className="content2-hyoshi">
                                                                        <b className="text-hyoshi">{finding.risk_level}</b>
                                                                    </div>
                                                                </div>
                                                                <div className="cell23-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <b className="text-hyoshi colorize-severity" data-value={finding.severity}>{finding.severity}</b>
                                                                    </div>
                                                                </div>
                                                                <div className="cell24-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <b className="text-hyoshi colorize-feasibility" data-value={finding.feasibility}>{finding.feasibility}</b>
                                                                    </div>
                                                                </div>
                                                                <div className="cell7-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <a className="text2-hyoshi finding-link" href={`#finding-${finding.id}`}>{finding.title}</a>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                        {finding_not_found_blocks.length > 0 && (
                                            <div className="detected-vulnerabilities-hyoshi avoid-break">
                                                <div className="shinkoku-hyokakijyun-hyoshi">
                                                    <div className="title-hyoshi">検出されなかった脆弱性一覧</div>
                                                </div>
                                                <div className="hyokakijyun-table-hyoshi">
                                                    <div className="hyokakijyun-table-in-hyoshi">
                                                        <div className="row-hyoshi">
                                                            <div className="cell16-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">番号</b>
                                                                </div>
                                                            </div>
                                                            <div className="cell1-hyoshi">
                                                                <div className="content2-hyoshi">
                                                                    <b className="text-hyoshi">内容</b>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {finding_not_found_blocks.map((finding, index) => (
                                                            <div className="row9-hyoshi" key={finding.id}>
                                                                <div className="cell21-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <b className="text-hyoshi">{index + 1}</b>
                                                                    </div>
                                                                </div>
                                                                <div className="cell7-hyoshi">
                                                                    <div className="content2-hyoshi">
                                                                        <a className="text2-hyoshi finding-link" href={`#finding-${finding.id}`}>{finding.title}</a>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {finding_blocks.map((finding, index) => (
                                    <FindingReportBlock key={finding.id} finding={finding} index={index} />
                                ))}
                                {finding_not_found_blocks.map((finding, index) => (
                                    <FindingReportBlock key={finding.id} finding={finding} index={index} />
                                ))}
                            </td>
                        </tr>
                    </tbody>
                </table>
    );
};

export default FullReportPreviewPage;
