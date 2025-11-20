import React from 'react';
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/default.css'; // Highlight.jsのデフォルトスタイルをインポート

// HTML文字列内のコードブロックをHighlight.jsでハイライトするヘルパー関数
const highlightCodeBlocksInHtml = (htmlString: string): string => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');
  doc.querySelectorAll('pre code').forEach((block) => {
    hljs.highlightElement(block as HTMLElement);
  });
  return doc.body.innerHTML;
};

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

interface FindingReportBlockProps {
    finding: Finding;
    index: number; // loop.indexの代わり
}

const FindingReportBlock: React.FC<FindingReportBlockProps> = ({ finding, index }) => {
    const getRiskLevelClass = (riskLevel: string) => {
        switch (riskLevel) {
            case '緊急': return 'area';
            case '高': return 'area2';
            case '中': return 'area3';
            case '低': return 'area8';
            case 'その他': return 'area4';
            default: return '';
        }
    };

    const getSeverityClass = (severity: string) => {
        switch (severity) {
            case '重大': return 'higaido-value';
            case '高': return 'higaido-value';
            case '中': return 'higaido-value';
            case '低': return 'higaido-value';
            case 'その他': return 'higaido-value';
            default: return '';
        }
    };

    const getFeasibilityClass = (feasibility: string) => {
        switch (feasibility) {
            case '高': return 'rectangle-parent';
            case '中': return 'rectangle-parent';
            case '低': return 'rectangle-parent';
            case '不可': return 'rectangle-parent';
            default: return '';
        }
    };

    const isDimmed = (feasibility: string, severity: string, currentFeasibility: string, currentSeverity: string) => {
        return !(feasibility === currentFeasibility && severity === currentSeverity);
    };

    const riskMatrix = [
        { feasibility: '高', severity: '重大', level: '緊急' },
        { feasibility: '高', severity: '高', level: '緊急' },
        { feasibility: '高', severity: '中', level: '高' },
        { feasibility: '高', severity: '低', level: '中' },
        { feasibility: '高', severity: 'その他', level: 'その他' },
        { feasibility: '中', severity: '重大', level: '緊急' },
        { feasibility: '中', severity: '高', level: '高' },
        { feasibility: '中', severity: '中', level: '中' },
        { feasibility: '中', severity: '低', level: '低' },
        { feasibility: '中', severity: 'その他', level: 'その他' },
        { feasibility: '低', severity: '重大', level: '高' },
        { feasibility: '低', severity: '高', level: '中' },
        { feasibility: '低', severity: '中', level: '低' },
        { feasibility: '低', severity: '低', level: '低' },
        { feasibility: '低', severity: 'その他', level: 'その他' },
        { feasibility: '不可', severity: '重大', level: '中' },
        { feasibility: '不可', severity: '高', level: '低' },
        { feasibility: '不可', severity: '中', level: '低' },
        { feasibility: '不可', severity: '低', level: '低' },
        { feasibility: '不可', severity: 'その他', level: 'その他' },
    ];

    const feasibilityOptions = ['高', '中', '低', '不可'];
    const severityOptions = ['重大', '高', '中', '低', 'その他'];

    return (
        <div className="report" id={`finding-${finding.id}`}>
            <div className="content">
                <div className="vuln-title-wrapper">
                    <b className="vuln-title">{index + 1}. {finding.title}</b>
                    {!finding.not_found && (
                        <div className="vulnmatrix">
                            <div className="jitsugendo">
                                <div className="div">実現度</div>
                            </div>
                            <div className="jitsugendo-values">
                                {feasibilityOptions.map((option) => (
                                    <div key={option} className={getFeasibilityClass(option)}>
                                        <div className="group-child"></div>
                                        <div className="div1">{option === '不可' ? '無' : option}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="higaido-values">
                                {severityOptions.map((option) => (
                                    <div key={option} className={getSeverityClass(option)}>
                                        <div className="higaido-value-child"></div>
                                        <div className="div5">{option}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="higaido">
                                <div className="div10">被害度</div>
                            </div>
                            <div className="kikendo">
                                <div className="kikendo-title">危険度</div>
                                <b className="kikendo-value">{finding.risk_level}</b>
                            </div>
                            <div className="internalmatrix">
                                {feasibilityOptions.map((fOption) => (
                                    <div className="row" key={fOption}>
                                        {severityOptions.map((sOption) => {
                                            const cell = riskMatrix.find(
                                                (item) => item.feasibility === fOption && item.severity === sOption
                                            );
                                            return (
                                                <div
                                                    key={`${fOption}-${sOption}`}
                                                    className={`vulnmatrixcell ${isDimmed(fOption, sOption, finding.feasibility, finding.severity) ? 'dimmed' : ''}`}
                                                >
                                                    <div className={getRiskLevelClass(cell?.level || '')}></div>
                                                    <b className="text">{cell?.level}</b>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                {!finding.not_found && finding.severity_reason && (
                    <div className="paragraph">
                        <div className="title">被害度理由</div>
                        <div className="content1">
                            <div id="severity-reason" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(finding.severity_reason, { async: false })) }}></div>
                        </div>
                    </div>
                )}
                {!finding.not_found && finding.feasibility_reason && (
                    <div className="paragraph">
                        <div className="title">実現度理由</div>
                        <div className="content1">
                            <div id="feasibility-reason" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(finding.feasibility_reason, { async: false })) }}></div>
                        </div>
                    </div>
                )}
                {finding.locations && finding.locations.length > 0 && (
                    <>
                        <div className="hasseikasyo">
                            <div className="title">{finding.not_found ? '調査箇所' : '発生箇所'}</div>
                        </div>
                        <div className="table">
                            <div className="row4">
                                <div className="cell">
                                    <div className="content3">
                                        <b className="text20">メソッド</b>
                                    </div>
                                </div>
                                <div className="cell1">
                                    <div className="content3">
                                        <b className="text20">URL</b>
                                    </div>
                                </div>
                                <div className="cell2">
                                    <div className="content3">
                                        <b className="text20">パラメータ</b>
                                    </div>
                                    </div>
                            </div>
                            {finding.locations.map((location, locIndex) => (
                                <div className="row5" key={locIndex}>
                                    <div className="cell3">
                                        <div className="content3">
                                            <div className="text23">{location.method}</div>
                                        </div>
                                    </div>
                                    <div className="cell4">
                                        <div className="content3">
                                            <div className="text23">{location.url}</div>
                                        </div>
                                    </div>
                                    <div className="cell5">
                                        <div className="content3">
                                            <div className="text23">{location.parameter}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
                <div className="paragraph avoid-break">
                    <div className="title">説明</div>
                    <div className="content1">
                        <div id="description" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(finding.description, { async: false })) }}></div>
                    </div>
                </div>
                {finding.reproduction_steps && finding.reproduction_steps.length > 0 && (
                    <div className="paragraph">
                        <div className="title">再現方法・詳細</div>
                        <div className="content1">
                            <ol className="ol">
                                {finding.reproduction_steps.map((step, stepIndex) => (
                                    <li className="li" key={stepIndex}>
                                        <div id="reproduction-step" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(step, { async: false })) }}></div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                )}
                {!finding.not_found && finding.solutions && (
                    <div className="paragraph avoid-break">
                        <div className="title">対策方法</div>
                        <div className="content1">
                            <div id="solutions" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(finding.solutions, { async: false })) }}></div>
                        </div>
                    </div>
                )}
                {finding.other_remarks && finding.other_remarks !== "" && (
                    <div className="paragraph avoid-break">
                        <div className="title">その他指摘事項</div>
                        <div className="content1">
                            <div id="other-remarks" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(finding.other_remarks, { async: false })) }}></div>
                        </div>
                    </div>
                )}
                {finding.references && finding.references.length > 0 && (
                    <div className="paragraph avoid-break">
                        <div className="title">参考文献</div>
                        <div className="content1">
                            <ol className="ol">
                                {finding.references.map((reference, refIndex) => (
                                    <li className="li" key={refIndex}>
                                        <div id="reference" dangerouslySetInnerHTML={{ __html: highlightCodeBlocksInHtml(marked.parse(reference, { async: false })) }}></div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FindingReportBlock;
