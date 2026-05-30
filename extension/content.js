(function() {
    console.log("%c [Extension] MACROS RESTORED - F6=VA No Connect | F7=HU Before | F10=HU After ", "background: #000; color: #ffaa00; font-weight: bold; font-size: 14px;");

    const keyMap = {
        'F2': 'timeclockpopover',
        'F4': 'end_call',
        'F5': 'end_call_am'
    };

    const DISPOSITION_DROPDOWN_ID = 'dialer_disposition';
    const NOTES_BOX_ID = 'dialer_notes';

    // Values
    const NO_ANSWER_VALUE = "12";
    const UNIDENTIFIED_HANGUP_VALUE = "105";
    const HANG_UP_BY_CONTACT = "6";
    const LEFT_MESSAGE_WITH_TP = "9";
    const CALL_INTERCEPT = "2";

    // Notes
    const DEAD_AIR_TEXT = "Dead Air";
    const CALL_DROPPED_TEXT = "Call Dropped"
    const VA_NO_CONNECT_TEXT = "VA didn't connect with SH";
    const UNID_HANGUP_BEFORE_TEXT = "TP HU before listening what it was about";
    const UNID_HANGUP_AFTER_TEXT = "TP HU after listening what it was about";
    const HANG_UP_BY_CONTACT_TEXT = "SH HU after listening what it was about";

    const RETRY_MS = 3000;

    // --- Stats Tracking Logic ---
    let shiftStats = JSON.parse(localStorage.getItem('crmShiftStats')) || { finish: 0, am: 0 };

    function updateStats(type) {
        if (type === 'finish') shiftStats.finish++;
        if (type === 'am') shiftStats.am++;
        localStorage.setItem('crmShiftStats', JSON.stringify(shiftStats));
        renderStats();
    }

    function renderStats() {
        const finishEl = document.getElementById('stat-finish');
        const amEl = document.getElementById('stat-am');
        if (finishEl) finishEl.textContent = shiftStats.finish;
        if (amEl) amEl.textContent = shiftStats.am;
    }

    function resetStats() {
        if (confirm("Reset counts for this shift?")) {
            shiftStats = { finish: 0, am: 0 };
            localStorage.setItem('crmShiftStats', JSON.stringify(shiftStats));
            renderStats();
        }
    }

    // --- Core Functions ---

    function findElement(id) {
        let el = document.getElementById(id);
        if (el) return el;
        const frames = document.querySelectorAll('iframe');
        for (let frame of frames) {
            try {
                const doc = frame.contentDocument || frame.contentWindow.document;
                const found = doc.getElementById(id);
                if (found) return found;
            } catch (err) {}
        }
        return null;
    }

    function triggerDeepClick(el) {
        if (!el) return;
        try { el.focus(); } catch(e) {}
        const opts = { bubbles: true, cancelable: true, view: window, buttons: 1 };
        el.dispatchEvent(new MouseEvent('mousedown', opts));
        el.dispatchEvent(new MouseEvent('mouseup', opts));
        el.dispatchEvent(new MouseEvent('click', opts));
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }

    function setDispositionAndNotes(dispoValue, notesText, successMsg) {
        let dropdown = findElement(DISPOSITION_DROPDOWN_ID);
        let notesBox = findElement(NOTES_BOX_ID);

        if (dropdown) {
            dropdown.value = dispoValue;
            dropdown.dispatchEvent(new Event('change', { bubbles: true }));
            dropdown.dispatchEvent(new Event('input', { bubbles: true }));
        }

        if (notesBox) {
            notesBox.value = notesText;
            notesBox.dispatchEvent(new Event('input', { bubbles: true }));
            notesBox.dispatchEvent(new Event('change', { bubbles: true }));
        }

        showToast(`✓ ${successMsg}`, '#4caf50');
    }

    function handleSmartSave() {
        const saveAll = findElement('save_disposition_all');
        const saveSingle = findElement('save_disposition');
        const btn = saveAll || saveSingle;
        if (btn) triggerDeepClick(btn);
        else showToast('❌ Save button not found', '#f44336');
    }

    function showToast(text, color) {
        const notify = document.createElement('div');
        notify.textContent = text;
        notify.style.cssText = `position:fixed;bottom:20px;right:20px;background:${color};color:white;padding:8px 16px;border-radius:4px;z-index:100001;font-family:monospace;font-size:14px;box-shadow:0 2px 5px rgba(0,0,0,0.2);`;
        document.body.appendChild(notify);
        setTimeout(() => notify.remove(), 2000);
    }

    // --- UI Generation Logic ---

    function createInterface() {
        if (document.getElementById('crm-macro-panel')) return;

        const panel = document.createElement('div');
        panel.id = 'crm-macro-panel';
        panel.style.cssText = `position:fixed;bottom:80px;right:20px;width:220px;background:#1e1e24;color:#fff;border-radius:8px;box-shadow:0 4px 15px rgba(0,0,0,0.4);font-family:sans-serif;z-index:100000;overflow:hidden;border:1px solid #333;`;

        panel.innerHTML = `
            <div style="background:#111;padding:10px;font-size:12px;font-weight:bold;color:#ffaa00;cursor:move;" id="crm-macro-header">
                Dialer Controller <span style="float:right;color:#aaa;cursor:pointer;" id="crm-macro-minimize">_</span>
            </div>
            <div id="crm-macro-body">
                <div style="background:#25252d;padding:8px 10px;font-size:11px;display:flex;justify-content:space-between;border-bottom:1px solid #333;">
                    <span>Finish: <b id="stat-finish" style="color:#4caf50;">0</b></span>
                    <span>AM: <b id="stat-am" style="color:#f57c00;">0</b></span>
                    <span id="crm-macro-reset" style="color:#d32f2f;cursor:pointer;font-weight:bold;">↺</span>
                </div>
                <div style="padding:10px;">
                    <button class="macro-btn" data-action="F2" style="background:#2a2a35;">🕒 Time Clock (F2)</button>
                    <button class="macro-btn" data-action="F4" style="background:#d32f2f;">📞 Finish Call (F4)</button>
                    <button class="macro-btn" data-action="F5" style="background:#f57c00;">🤖 Answer Machine (F5)</button>
                    <div style="border-top:1px solid #333;margin:8px 0;"></div>
                    <button class="macro-btn" data-action="F6" style="background:#00796b;">📴 VA No Connect (F6)</button>
                    <button class="macro-btn" data-action="F7" style="background:#0288d1;">🔇 HU BEFORE (F7)</button>
                    <button class="macro-btn" data-action="F10" style="background:#5c6bc0;">🔇 HU AFTER (F10)</button>
                    <button class="macro-btn" data-action="F8" style="background:#388e3c;">🔕 Dead Air (F8)</button>
		    <button class="macro-btn" data-action="F12" style="background:#453e3f;">🔕 Call Dropped (F12)</button>
                    <button class="macro-btn" data-action="F3" style="background:#ff8282;color:#000;font-weight:bold;"> 🔇 HU by contact (F3)</button>
                    <button class="macro-btn" data-action="F9" style="background:#ffaa00;color:#000;font-weight:bold;">💾 Smart Save (F9)</button>
                </div>
            </div>
        `;

        const style = document.createElement('style');
        style.innerHTML = `.macro-btn { width:100%; color:#fff; border:none; padding:8px; margin-bottom:6px; border-radius:4px; cursor:pointer; font-size:11px; text-align:left; transition:filter 0.2s; } .macro-btn:hover { filter:brightness(1.2); }`;
        document.head.appendChild(style);
        document.body.appendChild(panel);
        renderStats();

        panel.addEventListener('click', (e) => {
            if (e.target.id === 'crm-macro-reset') resetStats();
            const btn = e.target.closest('.macro-btn');
            if (!btn) return;
            const action = btn.getAttribute('data-action');
            handleKeyLogic(action);
        });

        // Draggable
        const header = document.getElementById('crm-macro-header');
        let isDragging = false, offsetL, offsetT;
        header.addEventListener('mousedown', (e) => {
            isDragging = true;
            offsetL = e.clientX - panel.getBoundingClientRect().left;
            offsetT = e.clientY - panel.getBoundingClientRect().top;
        });
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            panel.style.left = (e.clientX - offsetL) + 'px';
            panel.style.top = (e.clientY - offsetT) + 'px';
            panel.style.bottom = 'auto'; panel.style.right = 'auto';
        });
        document.addEventListener('mouseup', () => isDragging = false);
    }

    function handleKeyLogic(key) {
        if (key === 'F2') triggerDeepClick(findElement(keyMap['F2']));
        if (key === 'F4') { triggerDeepClick(findElement(keyMap['F4'])); updateStats('finish'); }
        if (key === 'F5') { triggerDeepClick(findElement(keyMap['F5'])); updateStats('am'); }
        if (key === 'F6') setDispositionAndNotes(CALL_INTERCEPT, VA_NO_CONNECT_TEXT, "VA didn't connect");
        if (key === 'F7') setDispositionAndNotes(UNIDENTIFIED_HANGUP_VALUE, UNID_HANGUP_BEFORE_TEXT, "HU Before");
        if (key === 'F10') setDispositionAndNotes(LEFT_MESSAGE_WITH_TP, UNID_HANGUP_AFTER_TEXT, "HU After");
        if (key === 'F8') setDispositionAndNotes(NO_ANSWER_VALUE, DEAD_AIR_TEXT, "Dead Air");
        if (key === 'F3') setDispositionAndNotes(HANG_UP_BY_CONTACT, HANG_UP_BY_CONTACT_TEXT, "HU BY CONTACT");
	if (key === 'F12') setDispositionAndNotes(NO_ANSWER_VALUE, CALL_DROPPED_TEXT, "CALL DROPPED")
        if (key === 'F9') handleSmartSave();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') createInterface();
    else window.addEventListener('DOMContentLoaded', createInterface);

    window.addEventListener('keydown', function(e) {
        if (['F6', 'F7', 'F8', 'F9', 'F10', 'F2', 'F4', 'F5', 'F12'].includes(e.key)) {
            e.preventDefault(); e.stopPropagation();
            handleKeyLogic(e.key);
        }
    }, true);
})();