/***
    ---------------------------------------------------------------------------

    Copyright (c) 2026 Space Cargo Unlimited S.A.S.

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

            http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

    This file is part of the openvocs project. https://openvocs.org

    ---------------------------------------------------------------------------
*//**
    @file           recording_notice.js

    @ingroup        components

    @brief          Recording notice for the openvocs voice console
                    (REC-609 / CMP-009, ported from the VOICE2DOC add-on).

                    Participants are told that all loops are recorded, for
                    which purposes, and that recordings are never used for
                    individual performance evaluation. Shows a permanent bar
                    on top of every page, with the data classification, and a
                    one-time acknowledgement dialog per browser (stored in
                    localStorage).

                    Enabled by RECORDING_NOTICE (default true, see
                    app/vocs/views/loops/js/default_config.js); set it to
                    false in /config_vocs.js to switch the notice off.

                    The bar height is published as the CSS variable
                    --recording_notice_height so that full-height layouts can
                    subtract it.

    ---------------------------------------------------------------------------
*/
(() => {
    // window.__v2dNotice: also set by the VOICE2DOC injected add-on, so that
    // only one notice is shown when both are present.
    if (window.__ovRecordingNotice || window.__v2dNotice) return;
    if (typeof RECORDING_NOTICE !== "undefined" && RECORDING_NOTICE === false) {
        // also keeps a Dockerfile-injected VOICE2DOC add-on from showing
        window.__ovRecordingNotice = window.__v2dNotice = { disabled: true };
        return;
    }

    // New key on purpose (the VOICE2DOC add-on used v2d-recording-notice-ack-v1):
    // the text changed, so everyone acknowledges once more.
    const STORAGE_KEY = "ov-recording-notice-ack-v1";
    const CLASSIFICATION = "CONFIDENTIAL";
    const FOOTER = "VOICE2DOC · REC-600 / REC-609 / CMP-009 · © Space Cargo Unlimited S.A.S. · " + CLASSIFICATION;

    const TEXT = {
        en: {
            banner: "All voice loops on this server are recorded for audit and compliance, and for quality control and improvement.",
            classification_label: "Data classification:",
            title: "Voice loops are recorded",
            body: [
                "All traffic on all voice loops of this openvocs service is recorded at all times: every transmission is stored per talker with loop, user, role and time.",
                "Purposes: (1) audit and compliance, (2) quality control and improvement of operations. Recordings are used for nothing else and are never used for individual performance evaluation.",
                "Recordings are kept on Space Cargo Unlimited infrastructure for the retention period set per loop classification, then deleted. Access is restricted to named audit, compliance and quality roles; every access is logged.",
                "Recordings and their metadata are classified " + CLASSIFICATION + " under the Space Cargo Unlimited data classification.",
                "Questions and rights requests (access, information): dpo@space-cu.com. Data protection notice: see the VOICE2DOC project page."
            ],
            ack: "I have read this notice",
            more: "details",
            lang: "FR"
        },
        fr: {
            banner: "Toutes les boucles vocales de ce serveur sont enregistrées pour l'audit et la conformité, ainsi que pour le contrôle et l'amélioration de la qualité.",
            classification_label: "Classification des données :",
            title: "Les boucles vocales sont enregistrées",
            body: [
                "L'ensemble du trafic de toutes les boucles vocales de ce service openvocs est enregistré en permanence : chaque transmission est conservée par locuteur avec la boucle, l'utilisateur, le rôle et l'heure.",
                "Finalités : (1) audit et conformité, (2) contrôle et amélioration de la qualité des opérations. Les enregistrements ne servent à rien d'autre et ne sont jamais utilisés pour l'évaluation individuelle des performances.",
                "Les enregistrements sont conservés sur l'infrastructure de Space Cargo Unlimited pendant la durée de conservation fixée par classification de boucle, puis supprimés. L'accès est réservé à des rôles nommés d'audit, de conformité et de qualité ; chaque accès est journalisé.",
                "Les enregistrements et leurs métadonnées sont classifiés " + CLASSIFICATION + " selon la classification des données de Space Cargo Unlimited.",
                "Questions et exercice des droits (accès, information) : dpo@space-cu.com. Notice de protection des données : voir la page projet VOICE2DOC."
            ],
            ack: "J'ai pris connaissance de cet avis",
            more: "détails",
            lang: "EN"
        }
    };

    let lang = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";

    const host = document.createElement("div");
    host.id = "ov_recording_notice";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
        .bar{position:fixed;top:0;left:0;right:0;z-index:2147483646;display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;padding:4px 12px;background:#7a1f1f;color:#fff;font:12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4)}
        .rec{display:inline-block;flex:none;width:9px;height:9px;border-radius:50%;background:#ff4d4f;box-shadow:0 0 6px #ff4d4f;animation:pulse 2s infinite}
        @keyframes pulse{50%{opacity:.35}}
        @media (prefers-reduced-motion:reduce){.rec{animation:none}}
        .bar b{font-weight:600}
        .bar .msg{flex:1 1 200px}
        .cls{flex:none;border:1px solid rgba(255,255,255,.7);border-radius:4px;padding:0 6px;font-weight:600;letter-spacing:.04em;white-space:nowrap}
        .bar button{flex:none;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:5px;padding:1px 7px;font:inherit;cursor:pointer}
        .ov{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;overflow:auto}
        .dlg{background:#20232b;color:#e8e9ec;border:1px solid #3a3f4b;border-radius:12px;max-width:560px;margin:16px;padding:20px 22px;font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)}
        .dlg h2{margin:0 0 10px;font-size:18px;display:flex;align-items:center;gap:10px}
        .dlg p{margin:8px 0}
        .dlg .cls{display:inline-block;margin:4px 0 2px;border-color:#c94b4b;color:#ff8a8a}
        .dlg .foot{color:#9aa0ab;font-size:11px;margin-top:14px}
        .dlg button.ok{background:#2f6feb;color:#fff;border:0;border-radius:7px;padding:8px 14px;font:inherit;cursor:pointer;margin-top:10px}
        .dlg button.lang{float:right;background:transparent;color:#9aa0ab;border:1px solid #3a3f4b;border-radius:5px;padding:2px 8px;font-size:12px;cursor:pointer}
    </style><div class="bar" id="bar" role="region" aria-label="Recording notice"></div><div id="dlg"></div>`;

    function acknowledged() {
        try {
            return !!localStorage.getItem(STORAGE_KEY);
        } catch (e) {
            return false;
        }
    }

    function render_bar() {
        const t = TEXT[lang];
        root.getElementById("bar").innerHTML =
            `<span class="rec"></span><b>REC</b><span class="msg">${t.banner}</span>` +
            `<span class="cls" title="${t.classification_label} ${CLASSIFICATION}">${CLASSIFICATION}</span>` +
            `<button id="more" type="button">${t.more}</button>`;
        root.getElementById("more").onclick = () => render_dialog(true);
    }

    function render_dialog(force) {
        const box = root.getElementById("dlg");
        if (!force && acknowledged()) {
            box.innerHTML = "";
            return;
        }
        const t = TEXT[lang];
        box.innerHTML = `<div class="ov"><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="title">` +
            `<button class="lang" id="lang" type="button">${t.lang}</button>` +
            `<h2 id="title"><span class="rec"></span>${t.title}</h2>` +
            `<span class="cls">${t.classification_label} ${CLASSIFICATION}</span>` +
            t.body.map(p => `<p>${p}</p>`).join("") +
            `<button class="ok" id="ok" type="button">${t.ack}</button>` +
            `<div class="foot">${FOOTER}</div></div></div>`;
        root.getElementById("lang").onclick = () => {
            lang = lang === "fr" ? "en" : "fr";
            render_bar();
            render_dialog(force);
        };
        const ok = root.getElementById("ok");
        ok.onclick = () => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({ at: new Date().toISOString(), lang }));
            } catch (e) { }
            console.log("[recording_notice] acknowledged", lang);
            box.innerHTML = "";
        };
        ok.focus();
    }

    function update_offset() {
        const height = root.getElementById("bar").offsetHeight + "px";
        document.documentElement.style.setProperty("--recording_notice_height", height);
    }

    function start() {
        document.body.appendChild(host);
        document.body.style.boxSizing = "border-box";
        document.body.style.paddingTop = "var(--recording_notice_height, 0px)";
        render_bar();
        update_offset();
        if (window.ResizeObserver)
            new ResizeObserver(update_offset).observe(root.getElementById("bar"));
        else
            window.addEventListener("resize", update_offset);
        render_dialog(false);
        window.__ovRecordingNotice = window.__v2dNotice = { host, acknowledged };
    }

    if (document.body) start();
    else document.addEventListener("DOMContentLoaded", start);
})();
