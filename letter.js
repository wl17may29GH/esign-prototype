/* 公函版面：排版、分頁、項次縮排、避孤與便函格式，取自使用者的 eFormalDoc 專案（公函製作模組 v1.0 Dev 1），改成只吃資料、不碰編輯畫面。 */
(function (root) {
    'use strict';
    const FORMAL = "<div class=\"preview-layout-upward\"><div class=\"red-header\"><div class=\"cgu-title-main\">長庚大學　函</div></div><div class=\"contact-details-container\"><div class=\"contact-details-block\"><div><span id=\"p-up-address-label\">地　　址：</span><span id=\"p-up-address\" class=\"val\"></span></div><div>承 辦 人：<span id=\"p-up-person\" class=\"val\">○○○</span></div><div>電　　話：<span id=\"p-up-phone\" class=\"val\"></span></div><div>傳　　真：<span id=\"p-up-fax\" class=\"val\"></span></div><div id=\"p-up-email-row\" style=\"display: none;\">電子信箱：<span id=\"p-up-email\" class=\"val\"></span></div></div></div><div class=\"recipient-row\">受文者：<span id=\"p-up-receiver\" class=\"val val-bold\">○○○○○○○</span></div><div class=\"metadata-block\"><div>發文日期：<span id=\"p-up-date\" class=\"val\">中華民國○○○年○○月○○日</span></div><div>發文字號：<span id=\"p-up-id\" class=\"val\">長庚大字第○○○○○○○○○○號</span></div><div>速　　別：<span id=\"p-up-speed\" class=\"val\">○○○</span></div><div>密等及解密條件或保密期限：<span id=\"p-up-secrecy\" class=\"val\">○○○</span></div><div>附　　件：<span id=\"p-up-attachment\" class=\"val\">○○○</span></div></div><div class=\"body-content\"><div class=\"content-section section-subject\"><span class=\"sec-title\">主旨：</span><div id=\"p-up-subject\" class=\"sec-body\">○○○○○○○</div></div><div class=\"content-section section-explanation\" style=\"margin-top: 15px;\"><span class=\"sec-title\">說明：</span><div id=\"p-up-explanation\" class=\"sec-body\">一、說明事項。</div></div></div><div class=\"footer-block\"><div class=\"cc-row\"><span class=\"label\">正本：</span><span id=\"p-up-original\" class=\"val\">○○○○○○</span></div><div class=\"cc-row\"><span class=\"label\">副本：</span><span id=\"p-up-cc\" class=\"val\">○○○○○○</span></div><div id=\"p-up-signature-seal\" class=\"signature-seal-block hidden\"><div class=\"signature-seal-box\">職名簽字章</div></div></div><div id=\"p-up-principal-signoff\" class=\"principal-signoff-block\"><span id=\"p-up-sign\"></span><div class=\"seal-box\"><div class=\"seal-box-title\">校長</div><div class=\"seal-box-desc\">職章</div></div></div></div>";
    const CONTACT = "<div class=\"pa-beta4-wrapper\"><div class=\"pa-top-meta-container-b4\"><table class=\"pa-meta-table-left-b4\"><colgroup><col style=\"width: 15mm;\"><col style=\"width: 4.5mm;\"><col style=\"width: 4.5mm;\"><col style=\"width: 4.5mm;\"><col style=\"width: 4.5mm;\"><col style=\"width: 4.5mm;\"><col style=\"width: 4.5mm;\"></colgroup><tbody><tr><td class=\"lbl-cell\" rowspan=\"2\">類別</td><td class=\"sub-lbl-cell\" colspan=\"2\">A</td><td class=\"sub-lbl-cell\" colspan=\"2\">B</td><td class=\"sub-lbl-cell\" colspan=\"2\">C</td></tr><tr><td class=\"chk-cell\" colspan=\"2\" id=\"p-pa-cat-A\"></td><td class=\"chk-cell\" colspan=\"2\" id=\"p-pa-cat-B\"></td><td class=\"chk-cell\" colspan=\"2\" id=\"p-pa-cat-C\"></td></tr><tr><td class=\"lbl-cell\" rowspan=\"2\">機密<br>別</td><td class=\"sub-lbl-cell\" colspan=\"3\">機密</td><td class=\"sub-lbl-cell\" colspan=\"3\">非機密</td></tr><tr><td class=\"chk-cell\" colspan=\"3\" id=\"p-pa-sec-yes\"></td><td class=\"chk-cell\" colspan=\"3\" id=\"p-pa-sec-no\"></td></tr></tbody></table><div class=\"pa-meta-title-box-b4\" id=\"p-pa-main-title\">業務接洽便函(稿)</div><table class=\"pa-meta-table-right-b4\"><colgroup><col style=\"width: 15mm;\"><col style=\"width: 12mm;\"><col style=\"width: 16mm;\"><col style=\"width: 17mm;\"></colgroup><tbody><tr><td class=\"lbl-cell\">銷案<br>日期</td><td class=\"val-cell-center handwriting-space\" colspan=\"3\" id=\"p-pa-close-date\"></td></tr><tr><td class=\"lbl-cell lbl-cell-multiline\">處理<br>日數</td><td class=\"val-cell-center\" id=\"p-pa-days-box\"><span id=\"p-pa-days\"></span></td><td class=\"lbl-cell lbl-cell-multiline\">預定保<br>存期限</td><td class=\"val-cell-center\" id=\"p-pa-years-box\"><span id=\"p-pa-years\"></span></td></tr><tr><td class=\"lbl-cell\">檔號</td><td class=\"val-cell-center\" colspan=\"3\" id=\"p-pa-doc-num\"></td></tr></tbody></table></div><div class=\"pa-serial-row-b4\">發文字號：<span id=\"p-pa-date-roc\">　　　年　　月　　日</span>庚大業洽字第<span id=\"p-pa-id-serial\">　　　　　</span>號</div><div class=\"pa-segment-container-b4\" id=\"preview-send-block\"><div class=\"pa-col-left\"><div class=\"pa-left-title-bar\">受　文　者</div><div class=\"pa-left-content-val\" style=\"font-weight: bold;\" id=\"p-pa-send-receiver\"></div><div class=\"pa-left-title-bar\">發文經辦部門</div><div class=\"pa-left-content-val\" id=\"p-pa-send-dept\"></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">經辦人</div><div class=\"pa-left-split-val\" id=\"p-pa-send-person\"></div></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">電　話</div><div class=\"pa-left-split-val\" id=\"p-pa-send-phone\"></div></div><div class=\"pa-left-attach-row\"><div class=\"pa-left-attach-lbl\">附　件</div><div class=\"pa-left-attach-val\" id=\"p-pa-send-attachment\"></div></div><div class=\"pa-left-split-row pa-left-split-center\"><span id=\"p-pa-status-free\"></span>&nbsp;&nbsp;<span id=\"p-pa-status-wait\"></span></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">待覆日期</div><div class=\"pa-left-split-val\" id=\"p-pa-send-reply-date\"></div></div></div><div class=\"pa-col-right\"><div class=\"pa-main-content-box\" id=\"p-pa-send-main-box\"></div><div class=\"pa-sig-grid-box\" id=\"p-pa-send-sig-box\"><div class=\"pa-sig-header-row\"><div class=\"pa-sig-header-cell\">校長</div><div class=\"pa-sig-header-cell\">會稿</div><div class=\"pa-sig-header-cell\">院(處)長</div><div class=\"pa-sig-header-cell\">單位主管</div><div class=\"pa-sig-header-cell\">經辦</div></div><div class=\"pa-sig-space-row\"><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div></div></div></div></div><div class=\"pa-block-divider-b4\"></div><div class=\"pa-segment-container-b4\" id=\"preview-reply-block\"><div class=\"pa-col-left\"><div class=\"pa-left-title-bar\">受　文　者</div><div class=\"pa-left-content-val\" style=\"font-weight: bold;\" id=\"p-pa-reply-receiver\"></div><div class=\"pa-left-title-bar\">覆文經辦部門</div><div class=\"pa-left-content-val\" id=\"p-pa-reply-dept\"></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">經辦人</div><div class=\"pa-left-split-val\" id=\"p-pa-reply-person\"></div></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">電　話</div><div class=\"pa-left-split-val\" id=\"p-pa-reply-phone\"></div></div><div class=\"pa-left-attach-row\"><div class=\"pa-left-attach-lbl\">附　件</div><div class=\"pa-left-attach-val\" id=\"p-pa-reply-attachment\"></div></div><div class=\"pa-left-split-row pa-left-split-center\"><span id=\"p-pa-reply-status-close\"></span>&nbsp;&nbsp;<span id=\"p-pa-reply-status-wait\"></span></div><div class=\"pa-left-split-row\"><div class=\"pa-left-split-lbl\">待覆日期</div><div class=\"pa-left-split-val\" id=\"p-pa-reply-date-val\"></div></div></div><div class=\"pa-col-right\"><div class=\"pa-main-content-box\" id=\"p-pa-reply-main-box\"></div><div class=\"pa-sig-grid-box\" id=\"p-pa-reply-sig-box\"><div class=\"pa-sig-header-row\"><div class=\"pa-sig-header-cell\">校長</div><div class=\"pa-sig-header-cell\">會稿</div><div class=\"pa-sig-header-cell\">院(處)長</div><div class=\"pa-sig-header-cell\">單位主管</div><div class=\"pa-sig-header-cell\">經辦</div></div><div class=\"pa-sig-space-row\"><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div><div class=\"pa-sig-space-cell\"></div></div></div></div></div><div class=\"pa-bottom-info-block-b4\"><div class=\"pa-bottom-line\">收文時間：<span id=\"p-pa-recv-time\">　　　年　　月　　日　　時　　分</span></div><div class=\"pa-bottom-line\">覆文字號：<span id=\"p-pa-reply-id\">　　　年　　月　　日庚大業洽字第　　　　　號</span></div></div></div>";
    const parts = iso => /^\d{4}-\d\d-\d\d$/.test(iso || '') ? [Number(iso.slice(0, 4)) - 1911, Number(iso.slice(5, 7)), Number(iso.slice(8))].map(String) : ['', '', ''];
    const dateRoc = (iso, none, head) => { const p = parts(iso); return p[0] ? `${head || ''}${p[0]} 年 ${p[1]} 月 ${p[2]} 日` : none; };

    // ==========================================
    // String & Text Formatting Utilities
    // ==========================================
    function escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Tokenize text into atomic units: currency, dates, numbers, English words, punctuation, and CJK characters
    function tokenizeText(text) {
        if (!text) return [];
        const tokenRegex = /(?:新[臺台]幣|NT\$|\$)?[\d,]+(?:\.\d+)?元(?:整)?|(?:民國)?\d+年(?:度)?|\d{1,2}月|\d{1,2}日|\d+(?:[,\.]\d+)+|[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*|\s+|./gu;
        return text.match(tokenRegex) || [];
    }

    // Protect dates, numbers, currency amounts, and English words from being truncated across lines
    function protectNoBreak(text) {
        if (!text) return '';
        const tokens = tokenizeText(text);
        return tokens.map(t => {
            const isAtomic = t.length > 1 && !/^\s+$/.test(t);
            const escaped = escapeHTML(t);
            return isAtomic ? `<span class="no-break">${escaped}</span>` : escaped;
        }).join('');
    }

    // Convert newlines to breaks and escape HTML, protecting dates, numbers, and words
    function formatHTML(text) {
        if (!text) return '';
        const lines = text.split('\n');
        return lines.map(line => protectNoBreak(line)).join('<br>');
    }

    // Calculate dynamic marker width and responsive level styling classes for outline items
    function getMarkerInfo(level, marker) {
        let emWidth = 0;
        for (const c of marker) {
            emWidth += c.charCodeAt(0) < 128 ? 0.5 : 1.0;
        }
        
        let markerWidthClass = 'expl-marker-w2';
        let levelClass = `expl-level-${level}`;
        let bodyClass = `expl-paragraph expl-level-${level}-body`;
        
        if (level === 1) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-1-w3';
                bodyClass = 'expl-paragraph expl-level-1-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-1';
                bodyClass = 'expl-paragraph expl-level-1-body';
            }
        } else if (level === 2) {
            if (emWidth >= 3.5) {
                markerWidthClass = 'expl-marker-w4';
                levelClass = 'expl-level-2-w4';
                bodyClass = 'expl-paragraph expl-level-2-w4-body';
            } else if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-2-w3';
                bodyClass = 'expl-paragraph expl-level-2-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-2';
                bodyClass = 'expl-paragraph expl-level-2-body';
            }
        } else if (level === 3) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-3-w3';
                bodyClass = 'expl-paragraph expl-level-3-w3-body';
            } else if (emWidth > 1.5) {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-3-w2';
                bodyClass = 'expl-paragraph expl-level-3-w2-body';
            } else {
                markerWidthClass = 'expl-marker-w15';
                levelClass = 'expl-level-3';
                bodyClass = 'expl-paragraph expl-level-3-body';
            }
        } else if (level === 4) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-4-w3';
                bodyClass = 'expl-paragraph expl-level-4-w3-body';
            } else if (emWidth > 1.5) {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-4-w2';
                bodyClass = 'expl-paragraph expl-level-4-w2-body';
            } else {
                markerWidthClass = 'expl-marker-w15';
                levelClass = 'expl-level-4';
                bodyClass = 'expl-paragraph expl-level-4-body';
            }
        } else if (level === 5) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-5-w3';
                bodyClass = 'expl-paragraph expl-level-5-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-5';
                bodyClass = 'expl-paragraph expl-level-5-body';
            }
        } else if (level === 6) {
            if (emWidth > 2.0) {
                markerWidthClass = 'expl-marker-w3';
                levelClass = 'expl-level-6-w3';
                bodyClass = 'expl-paragraph expl-level-6-w3-body';
            } else {
                markerWidthClass = 'expl-marker-w2';
                levelClass = 'expl-level-6';
                bodyClass = 'expl-paragraph expl-level-6-body';
            }
        }
        
        return { markerWidthClass, levelClass, bodyClass };
    }

    // Check if explanation has outline points
    function checkHasPoints(text) {
        if (!text) return false;
        const lines = text.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (/^[一二三四五六七八九十百]+[、]/.test(trimmed) ||
                /^[(（][一二三四五六七八九十百]+[)）]/.test(trimmed) ||
                /^\d+[、]/.test(trimmed) ||
                /^[(（]\d+[)）]/.test(trimmed) ||
                /^[甲乙丙丁戊己庚辛壬癸]+[、]/.test(trimmed) ||
                /^[(（][甲乙丙丁戊己庚辛壬癸]+[)）]/.test(trimmed)) {
                return true;
            }
        }
        return false;
    }

    // Convert explanation text to HTML, supporting hanging indent blocks for numbered points (Level 1-6)
    function formatExplanationHTML(text, hasPoints) {
        if (!text) return '';
        
        const lines = text.split('\n');
        let currentLevel = 0;
        let currentBodyClass = '';
        
        return lines.map(line => {
            const trimmed = line.trim();
            if (/^(\[分頁\]|【分頁】|\[pagebreak\])$/i.test(trimmed)) {
                return '<div class="expl-pagebreak-marker" style="display: none;"></div>';
            }
            if (hasPoints) {
                let detectedLevel = 0;
                let marker = '';
                let content = line;
                
                // Level 1: 一、
                if (/^[一二三四五六七八九十百]+[、]/.test(trimmed)) {
                    detectedLevel = 1;
                    const match = line.match(/^(\s*)([一二三四五六七八九十百]+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 2: (一)
                else if (/^[(（][一二三四五六七八九十百]+[)）]/.test(trimmed)) {
                    detectedLevel = 2;
                    const match = line.match(/^(\s*)([(（][一二三四五六七八九十百]+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 3: 1、
                else if (/^\d+[、]/.test(trimmed)) {
                    detectedLevel = 3;
                    const match = line.match(/^(\s*)(\d+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 4: (1)
                else if (/^[(（]\d+[)）]/.test(trimmed)) {
                    detectedLevel = 4;
                    const match = line.match(/^(\s*)([(（]\d+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 5: 甲、
                else if (/^[甲乙丙丁戊己庚辛壬癸]+[、]/.test(trimmed)) {
                    detectedLevel = 5;
                    const match = line.match(/^(\s*)([甲乙丙丁戊己庚辛壬癸]+[、])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                // Level 6: (甲)
                else if (/^[(（][甲乙丙丁戊己庚辛壬癸]+[)）]/.test(trimmed)) {
                    detectedLevel = 6;
                    const match = line.match(/^(\s*)([(（][甲乙丙丁戊己庚辛壬癸]+[)）])(.*)/);
                    if (match) {
                        marker = match[2];
                        content = match[3];
                    }
                }
                
                if (detectedLevel > 0) {
                    currentLevel = detectedLevel;
                    const markerInfo = getMarkerInfo(detectedLevel, marker);
                    currentBodyClass = markerInfo.bodyClass;
                    const escapedMarker = escapeHTML(marker);
                    const protectedContent = protectNoBreak(content);
                    return `<div class="expl-paragraph ${markerInfo.levelClass}"><span class="${markerInfo.markerWidthClass}">${escapedMarker}</span>${protectedContent}</div>`;
                } else {
                    if (currentLevel > 0 && currentBodyClass) {
                        return `<div class="${currentBodyClass}">${protectNoBreak(line)}</div>`;
                    } else {
                        return `<div class="expl-paragraph">${protectNoBreak(line)}</div>`;
                    }
                }
            } else {
                return `<div class="expl-paragraph">${protectNoBreak(line)}</div>`;
            }
        }).join('');
    }

    // Auto-fit dynamic proportional font scaling for main content box (主旨 + 說明) within fixed 84mm height
    function autoFitContentBox(boxEl) {
        if (!boxEl) return;
        
        boxEl.style.fontSize = '';
        boxEl.style.lineHeight = '';
        
        const clientH = boxEl.clientHeight;
        if (clientH <= 0) return;
        
        const fontSizes = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7];
        
        for (let i = 0; i < fontSizes.length; i++) {
            const sz = fontSizes[i];
            boxEl.style.fontSize = `${sz}pt`;
            const lh = sz <= 8.5 ? 1.25 : (sz <= 10 ? 1.3 : 1.35);
            boxEl.style.lineHeight = `${lh}`;
            
            if (boxEl.scrollHeight <= clientH + 1) {
                break;
            }
        }
    }

    // Auto-detect orphan characters on the last line of paragraphs and adjust letter spacing
    // Rule: Every paragraph (subject or explanation) multi-line ending must have at least 2 Chinese characters + punctuation (e.g. 「辦理。」「如下：」)
    function adjustElementOrphans(el) {
        if (!el) return;
        el.style.letterSpacing = ''; // Reset to clean state
        const text = el.textContent || '';
        if (text.length < 5) return;

        const originalHTML = el.innerHTML;
        const markerSpan = el.querySelector('[class^="expl-marker-"]');
        let textToSplit = '';
        let markerHTML = '';
        if (markerSpan) {
            markerHTML = markerSpan.outerHTML;
            textToSplit = text.substring(markerSpan.textContent.length);
        } else {
            textToSplit = text;
        }

        const tokens = tokenizeText(textToSplit);
        if (tokens.length <= 1) return;

        el.innerHTML = markerHTML + tokens.map(t => {
            const isAtomic = t.length > 1 && !/^\s+$/.test(t);
            const escaped = escapeHTML(t);
            return isAtomic ? `<span class="no-break">${escaped}</span>` : `<span>${escaped}</span>`;
        }).join('');

        const spans = el.querySelectorAll(':scope > span:not([class^="expl-marker-"])');
        if (spans.length === 0) {
            el.innerHTML = originalHTML;
            return;
        }

        const origEndsWithPunct = /[。，、；：？！…」』）\)]\s*$/.test(text);

        function getLastLineInfo() {
            if (spans.length === 0) return { lineCount: 0, charCount: 0, cjkCount: 0, hasPunct: false, lastLineText: '', isOrphan: false };
            const lastSpan = spans[spans.length - 1];
            const lastTop = lastSpan.getBoundingClientRect().top;
            const firstTop = spans[0].getBoundingClientRect().top;

            // If first token and last token have roughly same top (within 5px), it's only 1 line!
            if (Math.abs(lastTop - firstTop) <= 5) {
                return { lineCount: 1, charCount: textToSplit.length, cjkCount: 0, hasPunct: false, lastLineText: textToSplit, isOrphan: false };
            }

            // Multi-line: walk backwards from the end to collect tokens and count lines
            const lastLineTokens = [];
            let lineCount = 1;
            let currentLineTop = lastTop;
            for (let i = spans.length - 1; i >= 0; i--) {
                const top = spans[i].getBoundingClientRect().top;
                if (Math.abs(top - lastTop) <= 5) {
                    lastLineTokens.unshift(spans[i].textContent);
                }
                if (Math.abs(top - currentLineTop) > 5) {
                    lineCount++;
                    currentLineTop = top;
                }
            }

            const lastLineText = lastLineTokens.join('');
            const cleanText = lastLineText.replace(/\s+/g, '');
            const cjkMatches = cleanText.match(/[\u4e00-\u9fa5\u3400-\u4dbf]/g);
            const cjkCount = cjkMatches ? cjkMatches.length : 0;
            const hasPunct = /[。，、；：？！…」』）\)]/.test(cleanText);

            let isOrphan = false;
            if (lineCount > 1) {
                // Check if last line meets requirement:
                // "每個段落(不論主旨或說明)的最後一行至少要有2個中文字加標點符號，例如「辦理。」「如下：」"
                if (cjkCount >= 4 || cleanText.length >= 8) {
                    isOrphan = false; // Long line, safe
                } else if (origEndsWithPunct) {
                    if (cjkCount >= 2 && hasPunct) {
                        isOrphan = false; // Meets requirement: 2+ CJK chars + punct
                    } else if (cjkCount >= 3) {
                        isOrphan = false;
                    } else {
                        isOrphan = true; // Orphan! (e.g. 「理。」, 「。」, 「理」, 「辦理」 without punct)
                    }
                } else {
                    if (cjkCount >= 2 && cleanText.length >= 3) {
                        isOrphan = false;
                    } else {
                        isOrphan = true;
                    }
                }
            }

            return {
                lineCount: lineCount,
                charCount: cleanText.length,
                cjkCount: cjkCount,
                hasPunct: hasPunct,
                lastLineText: lastLineText,
                isOrphan: isOrphan
            };
        }

        const initialInfo = getLastLineInfo();
        const initialLines = initialInfo.lineCount;

        // Trigger only when multi-line and the last line is an orphan (< 2 CJK characters + punctuation)
        if (initialLines > 1 && initialInfo.isOrphan) {
            let resolved = false;

            // Strategy 1: Tighten letter-spacing slightly (-0.1px to -1.2px) to pull orphan back into the previous line
            const tightenSteps = [-0.1, -0.2, -0.3, -0.4, -0.5, -0.6, -0.7, -0.8, -0.9, -1.0, -1.1, -1.2];
            for (const sp of tightenSteps) {
                el.style.letterSpacing = `${sp}px`;
                const info = getLastLineInfo();
                if (info.lineCount < initialLines) {
                    resolved = true;
                    break;
                }
            }

            // Strategy 2: If tightening couldn't pull it up, gently expand (+0.1px to +1.4px)
            // to push preceding characters down so the last line has at least 2 Chinese characters + punctuation
            if (!resolved) {
                const expandSteps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];
                for (const sp of expandSteps) {
                    el.style.letterSpacing = `${sp}px`;
                    const info = getLastLineInfo();
                    if (info.lineCount === initialLines && !info.isOrphan) {
                        resolved = true;
                        break;
                    }
                }
            }

            if (!resolved) {
                el.style.letterSpacing = '';
            }
        }

        el.innerHTML = originalHTML;
    }
    function formalPages(container, host, m, v) {
        if (!container) return;

        // Create measurement div if not exists
        let measureDiv = null;
        if (!measureDiv) {
            measureDiv = document.createElement('div');
            measureDiv.id = 'a4-measure-workspace';
            measureDiv.className = 'a4-sheet show-grid template-upward';
            measureDiv.style.position = 'absolute';
            measureDiv.style.left = '-9999px';
            measureDiv.style.top = '0';
            measureDiv.style.visibility = 'hidden';
            measureDiv.style.height = 'auto';
            measureDiv.style.minHeight = '0';
            host.appendChild(measureDiv);
        }
        measureDiv.style.display = 'block';

        const category = m.kind;
        const mode = m.mode;
        const manualVal = m.to || '';
        const originalVal = v('up-original') || '';
        const ccVal = v('up-cc') || '';

        let recipientsList = [];
        let mainTitle = '長庚大學　函';

        if (mode === 'A') {
            const hasCc = ccVal.trim() !== '';
            recipientsList = [hasCc ? '如正、副本收受者' : '如正本收受者'];
            mainTitle = '長庚大學　函(稿)';
        } else if (mode === 'C') {
            recipientsList = [manualVal.trim() || '○○○○○○○'];
            mainTitle = '長庚大學　函';
        } else if (mode === 'B') {
            const parseRecipients = (text) => {
                if (!text) return [];
                return text.split(/[、,，\n]+/).map(s => s.trim()).filter(s => s.length > 0);
            };
            const originals = parseRecipients(originalVal);
            const ccs = parseRecipients(ccVal);
            const combined = originals.concat(ccs);
            const unique = [];
            combined.forEach(item => {
                if (unique.indexOf(item) === -1) unique.push(item);
            });
            recipientsList = unique.length > 0 ? unique : ['○○○○○○○'];
            mainTitle = '長庚大學　函';
        }

        container.innerHTML = '';

        recipientsList.forEach((recipient, recipientIndex) => {
            measureDiv.innerHTML = FORMAL;

            const titleMainEl = measureDiv.querySelector('.cgu-title-main');
            if (titleMainEl) titleMainEl.textContent = mainTitle;

            const setSafeText = (selector, text) => {
                const el = measureDiv.querySelector(selector);
                if (el) el.textContent = text;
            };
            const setSafeHTML = (selector, html) => {
                const el = measureDiv.querySelector(selector);
                if (el) el.innerHTML = html;
            };

            setSafeText('#p-up-address', v('up-address'));
            setSafeText('#p-up-person', v('up-person'));
            setSafeText('#p-up-phone', v('up-phone'));
            setSafeText('#p-up-fax', v('up-fax'));

            // 電子信箱 (選填)：勾選且有內容才於公文預覽呈現，其餘情況隱藏不佔高度
            const emailEnable = true;
            const emailVal = (v('up-email') || '').trim();
            const emailRow = measureDiv.querySelector('#p-up-email-row');
            if (emailRow) {
                if (emailEnable && emailVal) {
                    setSafeText('#p-up-email', emailVal);
                    emailRow.style.display = 'block';
                } else {
                    emailRow.style.display = 'none';
                }
            }

            setSafeText('#p-up-receiver', recipient);

            setSafeText('#p-up-date', dateRoc(v('up-date'), '中華民國 ○○○ 年 ○○ 月 ○○ 日', '中華民國 '));
            setSafeText('#p-up-sign', m.sign || '');

            const upIdNum = v('up-id-num') || '○○○○○○○○○○';
            setSafeText('#p-up-id', `長庚大字第 ${upIdNum} 號`);
            setSafeText('#p-up-speed', v('up-speed'));

            const secrecyVal = v('up-secrecy');
            const secrecyDurationVal = v('up-secrecy-duration').trim();
            let combinedSecrecy = secrecyVal || '';
            if (secrecyVal && secrecyDurationVal) {
                combinedSecrecy += ` (${secrecyDurationVal})`;
            }
            setSafeText('#p-up-secrecy', combinedSecrecy);
            setSafeText('#p-up-attachment', v('up-attachment') || '無');

            // Body Content
            setSafeHTML('#p-up-subject', formatHTML(v('up-subject')) || '○○○○○○○');
            const pSubj = measureDiv.querySelector('#p-up-subject');
            if (pSubj) adjustElementOrphans(pSubj);

            const explanationVal = v('up-explanation').trim();
            const hasExplanation = explanationVal !== '';
            const hasPoints = checkHasPoints(explanationVal);

            const explanationSection = measureDiv.querySelector('.section-explanation');
            if (explanationSection) {
                if (!hasExplanation) {
                    explanationSection.style.display = 'none';
                } else {
                    explanationSection.style.display = '';
                    if (hasPoints) {
                        explanationSection.classList.remove('layout-side-by-side');
                        explanationSection.classList.add('layout-stacked');
                    } else {
                        explanationSection.classList.remove('layout-stacked');
                        explanationSection.classList.add('layout-side-by-side');
                    }
                    const pExpl = measureDiv.querySelector('#p-up-explanation');
                    if (pExpl) pExpl.innerHTML = formatExplanationHTML(explanationVal, hasPoints);
                }
            }

            const upOrigVal = v('up-original');
            setSafeHTML('#p-up-original', upOrigVal ? protectNoBreak(upOrigVal) : '○○○○○○');
            const upCcVal = v('up-cc');
            setSafeHTML('#p-up-cc', upCcVal ? protectNoBreak(upCcVal) : '');

            // Signoff block toggles
            const signoffBlock = measureDiv.querySelector('#p-up-principal-signoff');
            if (signoffBlock) {
                signoffBlock.style.display = (category === 'upward') ? 'block' : 'none';
            }

            const footerBlock = measureDiv.querySelector('.footer-block');
            if (footerBlock) {
                const sigSeal = footerBlock.querySelector('#p-up-signature-seal');
                if (sigSeal) {
                    if (category === 'parallel_downward') {
                        sigSeal.classList.remove('hidden');
                    } else {
                        sigSeal.classList.add('hidden');
                    }
                }
            }

            // Line splitting helper
            function splitParagraphIntoLines(el, baseClass, bodyClass) {
                const originalHTML = el.innerHTML;
                const markerSpan = el.querySelector('[class^="expl-marker-"]');
                let textToSplit = '';
                let markerHTML = '';
                if (markerSpan) {
                    markerHTML = markerSpan.outerHTML;
                    textToSplit = el.textContent.substring(markerSpan.textContent.length);
                } else {
                    textToSplit = el.textContent;
                }

                const tokens = tokenizeText(textToSplit);
                el.innerHTML = markerHTML + tokens.map(t => {
                    const isAtomic = t.length > 1 && !/^\s+$/.test(t);
                    const escaped = escapeHTML(t);
                    return isAtomic ? `<span class="no-break">${escaped}</span>` : `<span>${escaped}</span>`;
                }).join('');
                const spans = el.querySelectorAll(':scope > span:not([class^="expl-marker-"])');

                const lines = [];
                if (spans.length === 0) {
                    lines.push(originalHTML);
                    el.innerHTML = originalHTML;
                    return [{ html: originalHTML, class: baseClass }];
                }

                let currentTop = spans[0].getBoundingClientRect().top;
                let currentLineText = '';

                spans.forEach(span => {
                    const top = span.getBoundingClientRect().top;
                    if (Math.abs(top - currentTop) > 5) {
                        lines.push(currentLineText);
                        currentLineText = '';
                        currentTop = top;
                    }
                    currentLineText += span.textContent;
                });
                if (currentLineText) lines.push(currentLineText);

                el.innerHTML = originalHTML;

                return lines.map((lineText, idx) => {
                    const protectedHTML = protectNoBreak(lineText);
                    const isLast = (idx === lines.length - 1);
                    const suffix = isLast ? ' expl-line-last' : ' expl-line-middle';
                    if (idx === 0) {
                        return { html: markerHTML + protectedHTML, class: baseClass + suffix };
                    } else {
                        return { html: protectedHTML, class: bodyClass + suffix };
                    }
                });
            }

            // Measurement
            const totalPrintableHeight = 925;
            const redHeader = measureDiv.querySelector('.red-header');
            const contactDetails = measureDiv.querySelector('.contact-details-container');
            const receiverRow = measureDiv.querySelector('.recipient-row');
            const metadataBlock = measureDiv.querySelector('.metadata-block');

            const headerHeight = (redHeader ? redHeader.offsetHeight : 0) +
                                 (contactDetails ? contactDetails.offsetHeight : 0) +
                                 (receiverRow ? receiverRow.offsetHeight : 0) +
                                 (metadataBlock ? metadataBlock.offsetHeight : 0) + 30;

            const page1Capacity = totalPrintableHeight - headerHeight;
            const page2Capacity = totalPrintableHeight;

            const subjectBlock = measureDiv.querySelector('.section-subject');
            const principalSignoff = measureDiv.querySelector('#p-up-principal-signoff');

            const items = [];
            if (subjectBlock) {
                items.push({
                    type: 'subject',
                    html: subjectBlock.innerHTML,
                    class: 'content-section section-subject',
                    height: subjectBlock.offsetHeight + 10
                });
            }

            if (hasExplanation) {
                const explBody = measureDiv.querySelector('#p-up-explanation');
                const elements = explBody.querySelectorAll('.expl-paragraph, .expl-pagebreak-marker');
                elements.forEach(el => {
                    if (el.classList.contains('expl-pagebreak-marker')) {
                        items.push({ type: 'page-break', height: 0 });
                        return;
                    }
                    const p = el;
                    adjustElementOrphans(p);
                    const letterSpacing = p.style.letterSpacing || '';
                    const baseClass = p.className;
                    let bodyClass = baseClass + '-body';
                    if (baseClass.includes('expl-level-1-w3')) bodyClass = 'expl-paragraph expl-level-1-w3-body';
                    else if (baseClass.includes('expl-level-1')) bodyClass = 'expl-paragraph expl-level-1-body';
                    else if (baseClass.includes('expl-level-2-w4')) bodyClass = 'expl-paragraph expl-level-2-w4-body';
                    else if (baseClass.includes('expl-level-2-w3')) bodyClass = 'expl-paragraph expl-level-2-w3-body';
                    else if (baseClass.includes('expl-level-2')) bodyClass = 'expl-paragraph expl-level-2-body';
                    else if (baseClass.includes('expl-level-3-w3')) bodyClass = 'expl-paragraph expl-level-3-w3-body';
                    else if (baseClass.includes('expl-level-3-w2')) bodyClass = 'expl-paragraph expl-level-3-w2-body';
                    else if (baseClass.includes('expl-level-3')) bodyClass = 'expl-paragraph expl-level-3-body';
                    else if (baseClass.includes('expl-level-4-w3')) bodyClass = 'expl-paragraph expl-level-4-w3-body';
                    else if (baseClass.includes('expl-level-4-w2')) bodyClass = 'expl-paragraph expl-level-4-w2-body';
                    else if (baseClass.includes('expl-level-4')) bodyClass = 'expl-paragraph expl-level-4-body';
                    else if (baseClass.includes('expl-level-5-w3')) bodyClass = 'expl-paragraph expl-level-5-w3-body';
                    else if (baseClass.includes('expl-level-5')) bodyClass = 'expl-paragraph expl-level-5-body';
                    else if (baseClass.includes('expl-level-6-w3')) bodyClass = 'expl-paragraph expl-level-6-w3-body';
                    else if (baseClass.includes('expl-level-6')) bodyClass = 'expl-paragraph expl-level-6-body';
                    else bodyClass = 'expl-paragraph';

                    const lines = splitParagraphIntoLines(p, baseClass, bodyClass);
                    lines.forEach(line => {
                        const testDiv = document.createElement('div');
                        testDiv.className = line.class;
                        testDiv.innerHTML = line.html;
                        testDiv.style.letterSpacing = letterSpacing;
                        measureDiv.appendChild(testDiv);
                        const h = (testDiv.offsetHeight || 34) + 4;
                        measureDiv.removeChild(testDiv);

                        items.push({
                            type: 'expl-line',
                            html: line.html,
                            class: line.class,
                            height: h,
                            letterSpacing: letterSpacing
                        });
                    });
                });
            }

            const footerItems = [];
            let footerHeight = 0;
            if (footerBlock) {
                footerItems.push(footerBlock.cloneNode(true));
                footerHeight += footerBlock.offsetHeight + 15;
            }
            if (principalSignoff && category === 'upward') {
                footerItems.push(principalSignoff.cloneNode(true));
                footerHeight += principalSignoff.offsetHeight + 15;
            }

            const pages = [];
            let currentPageItems = [];
            let currentHeight = 0;
            let isFirstPage = true;

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const capacity = isFirstPage ? page1Capacity : page2Capacity;

                if (item.type === 'page-break') {
                    if (currentPageItems.length > 0) {
                        pages.push({ isFirst: isFirstPage, items: currentPageItems, forcedBreak: true });
                        isFirstPage = false;
                        currentPageItems = [];
                        currentHeight = 0;
                    }
                    continue;
                }

                if (currentHeight + item.height > capacity && currentPageItems.length > 0) {
                    pages.push({ isFirst: isFirstPage, items: currentPageItems });
                    isFirstPage = false;
                    currentPageItems = [item];
                    currentHeight = item.height;
                } else {
                    currentPageItems.push(item);
                    currentHeight += item.height;
                }
            }

            const finalCapacity = isFirstPage ? page1Capacity : page2Capacity;
            if (currentHeight + footerHeight > finalCapacity && currentPageItems.length > 0) {
                pages.push({ isFirst: isFirstPage, items: currentPageItems });
                isFirstPage = false;
                pages.push({ isFirst: isFirstPage, items: [], footer: footerItems });
            } else {
                pages.push({ isFirst: isFirstPage, items: currentPageItems, footer: footerItems });
            }

            // Anti-Orphan Page Engine
            if (pages.length > 1) {
                const lastPage = pages[pages.length - 1];
                const prevPage = pages[pages.length - 2];

                if (lastPage.footer && !prevPage.forcedBreak) {
                    const lastExplCount = lastPage.items.filter(it => it.type === 'expl-line').length;
                    const prevExplCount = prevPage.items.filter(it => it.type === 'expl-line').length;

                    if (lastExplCount === 0 && prevExplCount >= 3) {
                        const pullCount = (prevExplCount >= 4) ? 2 : 1;
                        for (let k = 0; k < pullCount; k++) {
                            for (let idx = prevPage.items.length - 1; idx >= 0; idx--) {
                                if (prevPage.items[idx].type === 'expl-line') {
                                    const pulled = prevPage.items.splice(idx, 1)[0];
                                    lastPage.items.unshift(pulled);
                                    break;
                                }
                            }
                        }
                    } else if (lastExplCount === 1 && prevExplCount >= 3) {
                        for (let idx = prevPage.items.length - 1; idx >= 0; idx--) {
                            if (prevPage.items[idx].type === 'expl-line') {
                                const pulled = prevPage.items.splice(idx, 1)[0];
                                lastPage.items.unshift(pulled);
                                break;
                            }
                        }
                    }
                }
            }

            // Render pages inside container
            if (recipientIndex > 0) {
                const separator = document.createElement('div');
                separator.className = 'document-separator';
                container.appendChild(separator);
            }

            pages.forEach((page, index) => {
                const pageWrapper = document.createElement('div');
                pageWrapper.className = 'a4-page-wrapper';

                const pageDiv = document.createElement('div');
                pageDiv.className = 'a4-sheet show-grid template-upward';
                const isAbsoluteFirst = (recipientIndex === 0 && index === 0);
                pageDiv.id = isAbsoluteFirst ? 'a4-sheet' : `a4-sheet-rec-${recipientIndex}-p-${index + 1}`;

                if (page.isFirst) {
                    const p1Layout = document.createElement('div');
                    p1Layout.className = 'preview-layout-upward';
                    p1Layout.appendChild(redHeader.cloneNode(true));
                    p1Layout.appendChild(contactDetails.cloneNode(true));
                    p1Layout.appendChild(receiverRow.cloneNode(true));
                    p1Layout.appendChild(metadataBlock.cloneNode(true));

                    const bodyDiv = document.createElement('div');
                    bodyDiv.className = 'body-content';

                    let explContainer = null;
                    page.items.forEach(item => {
                        if (item.type === 'subject') {
                            const subjDiv = document.createElement('div');
                            subjDiv.className = item.class;
                            subjDiv.innerHTML = item.html;
                            bodyDiv.appendChild(subjDiv);
                        } else if (item.type === 'expl-line') {
                            if (!explContainer) {
                                explContainer = document.createElement('div');
                                explContainer.className = `content-section section-explanation ${hasPoints ? 'layout-stacked' : 'layout-side-by-side'}`;
                                const titleSpan = document.createElement('span');
                                titleSpan.className = 'sec-title';
                                titleSpan.textContent = '說明：';
                                explContainer.appendChild(titleSpan);

                                const bodyWrapper = document.createElement('div');
                                bodyWrapper.id = 'p-up-explanation';
                                bodyWrapper.className = 'sec-body';
                                explContainer.appendChild(bodyWrapper);
                                bodyDiv.appendChild(explContainer);
                            }
                            const lineDiv = document.createElement('div');
                            lineDiv.className = item.class;
                            lineDiv.innerHTML = item.html;
                            if (item.letterSpacing) lineDiv.style.letterSpacing = item.letterSpacing;
                            explContainer.querySelector('#p-up-explanation').appendChild(lineDiv);
                        }
                    });

                    p1Layout.appendChild(bodyDiv);
                    if (page.footer) {
                        page.footer.forEach(foot => p1Layout.appendChild(foot));
                    }
                    pageDiv.appendChild(p1Layout);
                } else {
                    const pxLayout = document.createElement('div');
                    pxLayout.className = 'preview-layout-upward';

                    const bodyDiv = document.createElement('div');
                    bodyDiv.className = 'body-content';

                    page.items.forEach(item => {
                        if (item.type === 'expl-line') {
                            const lineDiv = document.createElement('div');
                            lineDiv.className = item.class;
                            lineDiv.innerHTML = item.html;
                            if (item.letterSpacing) lineDiv.style.letterSpacing = item.letterSpacing;
                            bodyDiv.appendChild(lineDiv);
                        }
                    });

                    pxLayout.appendChild(bodyDiv);
                    if (page.footer) {
                        page.footer.forEach(foot => pxLayout.appendChild(foot));
                    }
                    pageDiv.appendChild(pxLayout);
                }

                const pageNumDiv = document.createElement('div');
                pageNumDiv.className = 'page-number-footer';
                pageNumDiv.textContent = `第 ${index + 1} 頁，共 ${pages.length} 頁`;
                pageDiv.appendChild(pageNumDiv);

                pageWrapper.appendChild(pageDiv);
                container.appendChild(pageWrapper);
            });
        });

        

        if (measureDiv) {
            measureDiv.innerHTML = '';
            measureDiv.style.display = 'none';
        }
    }
    function contactPage(container, host, m, v) {
        if (!container) return;

        container.innerHTML = '';

        const pageWrapper = document.createElement('div');
        pageWrapper.className = 'a4-page-wrapper';

        const pageDiv = document.createElement('div');
        pageDiv.id = 'a4-sheet';
        pageDiv.className = 'a4-sheet show-grid template-contact-letter';
        pageDiv.style.padding = '13mm';
        pageDiv.style.boxSizing = 'border-box';
        pageDiv.innerHTML = CONTACT;

        pageWrapper.appendChild(pageDiv);
        container.appendChild(pageWrapper);

        // 1. Table 1 Metadata
        const cat = v('pa-category');
        const catA = pageDiv.querySelector('#p-pa-cat-A');
        const catB = pageDiv.querySelector('#p-pa-cat-B');
        const catC = pageDiv.querySelector('#p-pa-cat-C');
        if (catA) catA.textContent = (cat === 'A') ? '✓' : '';
        if (catB) catB.textContent = (cat === 'B') ? '✓' : '';
        if (catC) catC.textContent = (cat === 'C') ? '✓' : '';

        const mode = m.mode;
        const isFormalDoc = (mode === 'B');
        const mainTitle = pageDiv.querySelector('#p-pa-main-title');
        if (mainTitle) {
            mainTitle.textContent = isFormalDoc ? '業務接洽便函' : '業務接洽便函(稿)';
        }

        // 業洽函選正式發對外函時，不論發文或回文，皆隱藏兩個區塊的主管簽核欄位 (簽核欄只用在內部提稿階段)
        if (isFormalDoc) {
            pageDiv.classList.add('pa-no-sig');
        } else {
            pageDiv.classList.remove('pa-no-sig');
        }

        const sendSigBox = pageDiv.querySelector('#p-pa-send-sig-box') || pageDiv.querySelector('#preview-send-block .pa-sig-grid-box');
        const replySigBox = pageDiv.querySelector('#p-pa-reply-sig-box') || pageDiv.querySelector('#preview-reply-block .pa-sig-grid-box');
        if (sendSigBox) {
            sendSigBox.style.display = isFormalDoc ? 'none' : '';
        }
        if (replySigBox) {
            replySigBox.style.display = isFormalDoc ? 'none' : '';
        }

        const secrecy = v('pa-secrecy');
        const secYes = pageDiv.querySelector('#p-pa-sec-yes');
        const secNo = pageDiv.querySelector('#p-pa-sec-no');
        if (secYes) secYes.textContent = (secrecy === '機密') ? '✓' : '';
        if (secNo) secNo.textContent = (secrecy === '非機密') ? '✓' : '';

        const closeYear = v('pa-close-year').trim();
        const closeMonth = v('pa-close-month').trim();
        const closeDay = v('pa-close-day').trim();
        let closeDate = '';
        if (closeYear || closeMonth || closeDay) {
            closeDate = `${closeYear || '　'}年${closeMonth || '　'}月${closeDay || '　'}日`;
        }
        const days = (v('pa-days') || '').trim();
        const years = (v('pa-years') || '').trim();
        const docNum = (v('pa-doc-num') || '').trim();

        const pCloseDate = pageDiv.querySelector('#p-pa-close-date');
        const pDaysBox = pageDiv.querySelector('#p-pa-days-box');
        const pYearsBox = pageDiv.querySelector('#p-pa-years-box');
        const pDocNum = pageDiv.querySelector('#p-pa-doc-num');
        if (pCloseDate) pCloseDate.textContent = closeDate;
        if (pDaysBox) pDaysBox.innerHTML = days ? `<span id="p-pa-days">${escapeHTML(days)}</span> 日` : '';
        if (pYearsBox) pYearsBox.innerHTML = years ? `<span id="p-pa-years">${escapeHTML(years)}</span>` : '';
        if (pDocNum) pDocNum.textContent = docNum;

        // Determine usage mode (發文 / 回文 / 發文+回文)
        const usage = m.usage;
        const isSendActive = (usage !== 'reply');
        const isReplyActive = (usage !== 'send');

        // Serial Row (發文字號，依公測反映移入發文區塊且先發文日期後發文字號，未填時不帶預設值保持空白)
        const sendYearVal = isSendActive ? (v('pa-date-year').trim() || '') : '';
        const sendMonthVal = isSendActive ? (v('pa-date-month').trim() || '') : '';
        const sendDayVal = isSendActive ? (v('pa-date-day').trim() || '') : '';
        const sendSerialVal = isSendActive ? (v('pa-id-serial').trim() || '') : '';

        const pDateRoc = pageDiv.querySelector('#p-pa-date-roc');
        const pIdSerial = pageDiv.querySelector('#p-pa-id-serial');
        if (pDateRoc) {
            if (!isSendActive || (!sendYearVal && !sendMonthVal && !sendDayVal)) {
                pDateRoc.textContent = '　　　年　　月　　日';
            } else {
                pDateRoc.textContent = `${sendYearVal || '　'} 年 ${sendMonthVal || '　'} 月 ${sendDayVal || '　'} 日`;
            }
        }
        if (pIdSerial) {
            if (!isSendActive || !sendSerialVal) {
                pIdSerial.textContent = '　　　　　';
            } else {
                pIdSerial.textContent = `　${sendSerialVal}　`;
            }
        }

        // 2. Send Block
        const sendReceiver = isSendActive ? (v('pa-send-receiver') || '') : '';
        const sendSubject = isSendActive ? (v('pa-send-subject') || '') : '';
        const sendExplanation = isSendActive ? (v('pa-send-explanation') || '') : '';
        const sendDept = isSendActive ? (v('pa-send-dept') || '') : '';
        const sendPerson = isSendActive ? (v('pa-send-person') || '') : '';
        const sendPhone = isSendActive ? (v('pa-send-phone') || '') : '';
        const sendAttachment = isSendActive ? (v('pa-send-attachment') || '') : '';
        const sendReplyStatus = v('pa-send-reply-status') || '待覆';

        const sendReplyYear = v('pa-send-reply-year').trim();
        const sendReplyMonth = v('pa-send-reply-month').trim();
        const sendReplyDay = v('pa-send-reply-day').trim();
        let sendReplyDate = '';
        if (isSendActive && sendReplyStatus === '待覆' && (sendReplyYear || sendReplyMonth || sendReplyDay)) {
            sendReplyDate = `${sendReplyYear || '　'}年${sendReplyMonth || '　'}月${sendReplyDay || '　'}日`;
        }

        const pSendReceiver = pageDiv.querySelector('#p-pa-send-receiver');
        const pSendDept = pageDiv.querySelector('#p-pa-send-dept');
        const pSendPerson = pageDiv.querySelector('#p-pa-send-person');
        const pSendPhone = pageDiv.querySelector('#p-pa-send-phone');
        const pSendAttachment = pageDiv.querySelector('#p-pa-send-attachment');
        const pStatusFree = pageDiv.querySelector('#p-pa-status-free');
        const pStatusWait = pageDiv.querySelector('#p-pa-status-wait');
        const pSendReplyDate = pageDiv.querySelector('#p-pa-send-reply-date');

        if (pSendReceiver) pSendReceiver.textContent = sendReceiver;
        if (pSendDept) pSendDept.textContent = sendDept;
        if (pSendPerson) pSendPerson.textContent = sendPerson;
        if (pSendPhone) pSendPhone.textContent = sendPhone;
        if (pSendAttachment) pSendAttachment.textContent = sendAttachment;
        if (pStatusFree) pStatusFree.textContent = isSendActive ? (sendReplyStatus === '免覆' ? '■免覆' : '□免覆') : '';
        if (pStatusWait) pStatusWait.textContent = isSendActive ? (sendReplyStatus === '待覆' ? '■待覆' : '□待覆') : '';
        if (pSendReplyDate) pSendReplyDate.textContent = sendReplyDate;

        // Dynamic render for Send Main Box (主文欄位：主旨 + 說明)
        const sendMainBox = pageDiv.querySelector('#p-pa-send-main-box');
        if (sendMainBox) {
            if (isSendActive && (sendSubject || sendExplanation)) {
                let html = '';
                if (sendSubject) {
                    html += `<div class="content-section section-subject"><span class="sec-title">主旨：</span><div id="p-pa-send-subject" class="sec-body">${protectNoBreak(sendSubject)}</div></div>`;
                }
                if (sendExplanation) {
                    const sendHasPoints = checkHasPoints(sendExplanation);
                    const layoutClass = sendHasPoints ? 'layout-stacked' : 'layout-side-by-side';
                    html += `<div id="p-pa-send-expl-wrapper" class="content-section section-explanation ${layoutClass}"><span class="sec-title">說明：</span><div id="p-pa-send-explanation" class="sec-body">${formatExplanationHTML(sendExplanation, sendHasPoints)}</div></div>`;
                }
                sendMainBox.innerHTML = html;
            } else {
                sendMainBox.innerHTML = '';
            }
        }

        // 3. Reply Block
        const replyReceiver = isReplyActive ? (v('pa-reply-receiver') || '') : '';
        const replySubject = isReplyActive ? (v('pa-reply-subject') || '') : '';
        const replyExplanation = isReplyActive ? (v('pa-reply-explanation') || '') : '';
        const replyDept = isReplyActive ? (v('pa-reply-dept') || '') : '';
        const replyPerson = isReplyActive ? (v('pa-reply-person') || '') : '';
        const replyPhone = isReplyActive ? (v('pa-reply-phone') || '') : '';
        const replyAttachment = isReplyActive ? (v('pa-reply-attachment') || '') : '';
        const replyCloseStatus = v('pa-reply-close-status') || '銷案';

        const replyYear = v('pa-reply-year').trim();
        const replyMonth = v('pa-reply-month').trim();
        const replyDay = v('pa-reply-day').trim();
        let replyDate = '';
        if (isReplyActive && replyCloseStatus === '待覆' && (replyYear || replyMonth || replyDay)) {
            replyDate = `${replyYear || '　'}年${replyMonth || '　'}月${replyDay || '　'}日`;
        }

        const pReplyReceiver = pageDiv.querySelector('#p-pa-reply-receiver');
        const pReplyDept = pageDiv.querySelector('#p-pa-reply-dept');
        const pReplyPerson = pageDiv.querySelector('#p-pa-reply-person');
        const pReplyPhone = pageDiv.querySelector('#p-pa-reply-phone');
        const pReplyAttachment = pageDiv.querySelector('#p-pa-reply-attachment');
        const pReplyStatusClose = pageDiv.querySelector('#p-pa-reply-status-close');
        const pReplyStatusWait = pageDiv.querySelector('#p-pa-reply-status-wait');
        const pReplyDateVal = pageDiv.querySelector('#p-pa-reply-date-val');
        const pRecvTime = pageDiv.querySelector('#p-pa-recv-time');
        const pReplyId = pageDiv.querySelector('#p-pa-reply-id');

        if (pReplyReceiver) pReplyReceiver.textContent = replyReceiver;
        if (pReplyDept) pReplyDept.textContent = replyDept;
        if (pReplyPerson) pReplyPerson.textContent = replyPerson;
        if (pReplyPhone) pReplyPhone.textContent = replyPhone;
        if (pReplyAttachment) pReplyAttachment.textContent = replyAttachment;
        if (pReplyStatusClose) pReplyStatusClose.textContent = isReplyActive ? (replyCloseStatus === '銷案' ? '■銷案' : '□銷案') : '';
        if (pReplyStatusWait) pReplyStatusWait.textContent = isReplyActive ? (replyCloseStatus === '待覆' ? '■待覆' : '□待覆') : '';
        if (pReplyDateVal) pReplyDateVal.textContent = replyDate;

        // Dynamic render for Reply Main Box (主文欄位：主旨 + 說明)
        const replyMainBox = pageDiv.querySelector('#p-pa-reply-main-box');
        if (replyMainBox) {
            if (isReplyActive && (replySubject || replyExplanation)) {
                let html = '';
                if (replySubject) {
                    html += `<div class="content-section section-subject"><span class="sec-title">主旨：</span><div id="p-pa-reply-subject" class="sec-body">${protectNoBreak(replySubject)}</div></div>`;
                }
                if (replyExplanation) {
                    const replyHasPoints = checkHasPoints(replyExplanation);
                    const layoutClass = replyHasPoints ? 'layout-stacked' : 'layout-side-by-side';
                    html += `<div id="p-pa-reply-expl-wrapper" class="content-section section-explanation ${layoutClass}"><span class="sec-title">說明：</span><div id="p-pa-reply-explanation" class="sec-body">${formatExplanationHTML(replyExplanation, replyHasPoints)}</div></div>`;
                }
                replyMainBox.innerHTML = html;
            } else {
                replyMainBox.innerHTML = '';
            }
        }

        // Bottom Details (收文時間與覆文字號，依公測反映增列於回文區塊，未填時不帶預設值保持空白)
        const recvYear = isReplyActive ? (v('pa-recv-year').trim() || '') : '';
        const recvMonth = isReplyActive ? (v('pa-recv-month').trim() || '') : '';
        const recvDay = isReplyActive ? (v('pa-recv-day').trim() || '') : '';
        const recvHour = isReplyActive ? (v('pa-recv-hour').trim() || '') : '';
        const recvMinute = isReplyActive ? (v('pa-recv-minute').trim() || '') : '';

        if (pRecvTime) {
            if (!isReplyActive || (!recvYear && !recvMonth && !recvDay && !recvHour && !recvMinute)) {
                pRecvTime.textContent = '　　　年　　月　　日　　時　　分';
            } else {
                pRecvTime.textContent = `${recvYear || '　'} 年 ${recvMonth || '　'} 月 ${recvDay || '　'} 日　${recvHour || '　'} 時 ${recvMinute || '　'} 分`;
            }
        }

        const replyDocYear = isReplyActive ? (v('pa-reply-doc-year').trim() || '') : '';
        const replyDocMonth = isReplyActive ? (v('pa-reply-doc-month').trim() || '') : '';
        const replyDocDay = isReplyActive ? (v('pa-reply-doc-day').trim() || '') : '';
        const replyIdSerial = isReplyActive ? (v('pa-reply-id-serial').trim() || '') : '';

        if (pReplyId) {
            if (!isReplyActive || (!replyDocYear && !replyDocMonth && !replyDocDay && !replyIdSerial)) {
                pReplyId.textContent = '　　　年　　月　　日庚大業洽字第　　　　　號';
            } else {
                const datePart = (!replyDocYear && !replyDocMonth && !replyDocDay)
                    ? '　　　年　　月　　日'
                    : `${replyDocYear || '　'} 年 ${replyDocMonth || '　'} 月 ${replyDocDay || '　'} 日`;
                const serialPart = replyIdSerial ? `　${replyIdSerial}　` : '　　　　　';
                pReplyId.textContent = `${datePart}庚大業洽字第${serialPart}號`;
            }
        }

        // Dynamic font fitting for main content boxes
        if (sendMainBox) {
            if (sendMainBox.innerHTML.trim() !== '') {
                autoFitContentBox(sendMainBox);
            } else {
                sendMainBox.style.fontSize = '';
                sendMainBox.style.lineHeight = '';
            }
        }
        if (replyMainBox) {
            if (replyMainBox.innerHTML.trim() !== '') {
                autoFitContentBox(replyMainBox);
            } else {
                replyMainBox.style.fontSize = '';
                replyMainBox.style.lineHeight = '';
            }
        }

        // Apply Single-character Orphan Control to Send & Reply Subjects and Explanations
        const pSendSubject = pageDiv.querySelector('#p-pa-send-subject');
        const pSendExplanation = pageDiv.querySelector('#p-pa-send-explanation');
        if (pSendSubject) adjustElementOrphans(pSendSubject);
        if (pSendExplanation) {
            const paragraphs = pSendExplanation.querySelectorAll('.expl-paragraph');
            paragraphs.forEach(p => adjustElementOrphans(p));
        }

        const pReplySubject = pageDiv.querySelector('#p-pa-reply-subject');
        const pReplyExplanation = pageDiv.querySelector('#p-pa-reply-explanation');
        if (pReplySubject) adjustElementOrphans(pReplySubject);
        if (pReplyExplanation) {
            const paragraphs = pReplyExplanation.querySelectorAll('.expl-paragraph');
            paragraphs.forEach(p => adjustElementOrphans(p));
        }

        
        
    }
    /* 表單資料轉成版面需要的欄位 */
    const MAP = { 'up-address': 'l15', 'up-person': 'l16', 'up-phone': 'l17', 'up-fax': 'l18', 'up-email': 'l19', 'up-date': 'l7', 'up-speed': 'l9', 'up-attachment': 'l14', 'up-subject': 'a1', 'up-explanation': 'a2', 'up-original': 'l5', 'up-cc': 'l6',
        'pa-category': 'm1', 'pa-secrecy': 'm2', 'pa-days': 'm3', 'pa-years': 'm4', 'pa-doc-num': 'm5', 'pa-send-receiver': 'c3', 'pa-send-subject': 'a1', 'pa-send-explanation': 'a2', 'pa-send-dept': 'c4', 'pa-send-person': 'l16', 'pa-send-phone': 'l17', 'pa-send-attachment': 'l14', 'pa-send-reply-status': 'c5',
        'pa-reply-receiver': 'r7', 'pa-reply-subject': 'r1', 'pa-reply-explanation': 'r2', 'pa-reply-dept': 'r8', 'pa-reply-person': 'r9', 'pa-reply-phone': 'r10', 'pa-reply-attachment': 'r11', 'pa-reply-close-status': 'r12' };
    const DATES = { 'pa-close': 'm6', 'pa-send-reply': 'c6', 'pa-recv': 'r3', 'pa-reply-doc': 'r5', 'pa-reply': 'r13' };
    function values(d, no) {
        const o = {};
        for (const [k, f] of Object.entries(MAP)) o[k] = String(d[f] ?? '');
        for (const [k, f] of Object.entries(DATES)) ['year', 'month', 'day'].forEach((p, i) => { o[`${k}-${p}`] = parts(d[f])[i]; });
        ['year', 'month', 'day'].forEach((p, i) => { o['pa-date-' + p] = parts(d.l7 || d.c7)[i]; });
        o['up-id-num'] = no || ''; o['pa-id-serial'] = String(d.l1 === '發文與回文' ? d.c8 || '' : no || ''); o['pa-reply-id-serial'] = no || '';
        const t = String(d.r4 || '').match(/(\d{1,2})\D+(\d{1,2})/); o['pa-recv-hour'] = t ? t[1] : ''; o['pa-recv-minute'] = t ? t[2] : '';
        o['up-secrecy'] = d.l10 && d.l10 !== '無' ? d.l10 : '';
        o['up-secrecy-duration'] = !o['up-secrecy'] ? '' : d.l11 === SEC[0] ? (parts(d.l12)[0] ? `本件至 ${parts(d.l12)[0]} 年 ${parts(d.l12)[1]} 月 ${parts(d.l12)[2]} 日解密` : '') : d.l11 === SEC[1] ? SEC[1] : d.l11 ? String(d.l13 || '') : '';
        return o;
    }
    const SEC = ['本件至某年某月某日解密', '本件於公布時解密', '其他'];
    /* 在畫面外以原尺寸排版，再把頁面交回，縮放不影響分頁 */
    function draw(box, m) {
        const host = document.createElement('div'), pages = document.createElement('div'), o = values(m.data, m.no), v = k => o[k] || '';
        host.className = 'a4box'; host.style.cssText = 'position:absolute;left:-99999px;top:0;width:210mm;visibility:hidden'; host.appendChild(pages); document.body.appendChild(host);
        try { (m.kind === 'contact' ? contactPage : formalPages)(pages, host, m, v); } finally { host.remove(); }
        pages.querySelectorAll('.a4-sheet').forEach(x => x.classList.toggle('show-grid', !!m.grid));
        box.replaceChildren(...pages.childNodes);
        return box.querySelectorAll('.a4-sheet').length;
    }
    /* 讀入 eFormalDoc 匯出的草稿。字號由系統編、發文日期由總務處填，都不帶入 */
    function fromDraft(j) {
        const kinds = { upward: 'up', parallel_downward: 'par', contact_letter: 'contact' }, kind = kinds[j?.docCategory]; if (!kind) throw Error('這不是 eFormalDoc 匯出的公函草稿');
        const iso = (y, mo, d) => y && mo && d ? `${Number(y) + 1911}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '', d = {}, put = (k, x) => { if (x != null && x !== '') d[k] = String(x); };
        if (kind !== 'contact') {
            const P = { a1: 'upSubject', a2: 'upExplanation', l5: 'upOriginal', l6: 'upCc', l9: 'upSpeed', l14: 'upAttachment', l15: 'upAddress', l16: 'upPerson', l17: 'upPhone', l18: 'upFax' };
            for (const k in P) put(k, j[P[k]]); if (j.upEmailEnable) put('l19', j.upEmail); put('l10', j.upSecrecy || '無');
            if (j.upSecrecy && j.upSecrecyDuration) { if (j.upSecrecyDuration === SEC[1]) d.l11 = SEC[1]; else { d.l11 = SEC[2]; d.l13 = String(j.upSecrecyDuration); } }
        } else {
            d.l1 = { send: '只發文', reply: '只回文' }[j.paUsageMode] || '發文與回文';
            const P = { m1: 'paCategory', m2: 'paSecrecy', m3: 'paDays', m4: 'paYears', m5: 'paDocNum', c3: 'paSendReceiver', a1: 'paSendSubject', a2: 'paSendExplanation', c4: 'paSendDept', l16: 'paSendPerson', l17: 'paSendPhone', l14: 'paSendAttachment', c5: 'paSendReplyStatus', r7: 'paReplyReceiver', r1: 'paReplySubject', r2: 'paReplyExplanation', r8: 'paReplyDept', r9: 'paReplyPerson', r10: 'paReplyPhone', r11: 'paReplyAttachment', r12: 'paReplyCloseStatus' };
            for (const k in P) put(k, j[P[k]]);
            put('m6', iso(j.paCloseYear, j.paCloseMonth, j.paCloseDay)); put('c6', iso(j.paSendReplyYear, j.paSendReplyMonth, j.paSendReplyDay)); put('r3', iso(j.paRecvYear, j.paRecvMonth, j.paRecvDay)); put('r13', iso(j.paReplyYear, j.paReplyMonth, j.paReplyDay));
            if (j.paRecvHour) put('r4', `${String(j.paRecvHour).padStart(2, '0')}:${String(j.paRecvMinute || 0).padStart(2, '0')}`);
            if (d.l1 === '發文與回文') { put('c8', j.paIdSerial); put('c7', iso(j.paDateYear, j.paDateMonth, j.paDateDay)); }
        }
        return { kind, data: d };
    }
    /* 另存 PDF 的檔名：主旨前 10 字_日期 */
    function fileName(s) {
        const t = Array.from(String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 10).join('').replace(/^[\s.]+|[\s.,;。，、；：]+$/g, ''), n = new Date();
        return t ? `${t}_${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getDate()).padStart(2, '0')}` : '';
    }
    root.Letter = { draw, fromDraft, fileName, SEC, values };
})(typeof window === 'undefined' ? globalThis : window);
