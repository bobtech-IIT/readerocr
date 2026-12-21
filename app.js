/**
 * Sorigin Group - Reader OCR V3 (app.js)
 * Core client-side parser, universal API gateway, SheetJS Excel hyperlinks, Chart.js visualizer & jsPDF compiler.
 */

// Safe localStorage/sessionStorage Wrapper to protect against Incognito/restrictive browser SecurityErrors
const safeStorage = {
    getItem: (key, isSession = false) => {
        try {
            return isSession ? sessionStorage.getItem(key) : localStorage.getItem(key);
        } catch (e) {
            console.warn(`Browser storage access blocked for key "${key}". Using active memory fallback.`);
            return safeStorage._mem[key] || null;
        }
    },
    setItem: (key, val, isSession = false) => {
        try {
            if (isSession) sessionStorage.setItem(key, val);
            else localStorage.setItem(key, val);
        } catch (e) {
            console.warn(`Browser storage write blocked for key "${key}". Storing in active memory instead.`);
            safeStorage._mem[key] = val;
        }
    },
    removeItem: (key, isSession = false) => {
        try {
            if (isSession) sessionStorage.removeItem(key);
            else localStorage.removeItem(key);
        } catch (e) {
            delete safeStorage._mem[key];
        }
    },
    _mem: {}
};

// Define the 17 locked Excel Headers in order matching the Recent Extractions Table
const EXCEL_HEADERS = [
    'Candidate Name', 'Mobile No.', 'Email ID', 'Experience', 'Qualification',
    'Specialisation', 'Certification', 'Current Company', 'Current Designation',
    'Achievement', 'Languages Known', 'Skills', 'Date of Birth',
    'Linkedin Profile URL', 'Address', 'Location', 'Marital Status',
    'Position Title'
];

// In-Memory state management (Initialized with V3 advanced cognitive mock data)
let appState = {
    files: [],            // Uploaded files queue
    jobPositions: {
        "Commercial sales": ["Ahmedabad", "Chennai", "Coimbatore", "Delhi", "Mumbai", "Pune", "Vadodara"],
        "EB Claim - Support": ["Pune"],
        "EB Placement - Support": ["Pune"],
        "Liability & Commercial line": ["Mumbai"],
        "Liability Placement - Support": ["Pune"],
        "OEM Business & Inhouse": ["Pune"],
        "Surety Bond & Trade Credit": ["Pune"]
    },
    selectedPosition: "Commercial sales",
    selectedLocation: "Ahmedabad",
    parsedRecords: [
        {
            fileId: 'sarah_jenkins_mock',
            fileName: 'Sarah_Jenkins_CV.pdf',
            data: {
                candidateName: 'Sarah Jenkins',
                mobileNo: '+44 7700 900077',
                emailId: 's.jenkins@email.com',
                experience: '8 Years',
                qualification: 'MSc Computer Science',
                specialisation: 'Software Engineering',
                certification: 'AWS Solutions Architect',
                currentCompany: 'TechNova Systems',
                currentDesignation: 'Senior Dev',
                achievement: 'Lead 2023 Cloud Migration',
                languagesKnown: 'English, French',
                skills: 'Python, AWS, React',
                dateOfBirth: '12/05/1992',
                linkedinProfileUrl: 'linkedin.com/in/sjenkins',
                address: '24 Baker St.',
                location: 'London',
                maritalStatus: 'Single'
            },
            positionTitle: 'Commercial sales',
            // Advanced V3 Role-Fit cognitive fields (used for Priority Shortlist & PDF Reports)
            bestFitRole: 'Senior Cloud Engineer',
            matchScore: 95,
            roleExplanation: '8 years experience with MSc CS, certified AWS Solutions Architect, and led cloud migrations.'
        },
        {
            fileId: 'marcus_vong_mock',
            fileName: 'Marcus_Vong_CV.docx',
            data: {
                candidateName: 'Marcus Vong',
                mobileNo: '+65 8123 4567',
                emailId: 'marcus.v@provider.net',
                experience: '4 Years',
                qualification: 'BBA Marketing',
                specialisation: 'Digital Growth',
                certification: 'Google Ads Expert',
                currentCompany: 'missing value',
                currentDesignation: 'Growth Lead',
                achievement: '300% User Growth in Q4',
                languagesKnown: 'English, Mandarin',
                skills: 'SEO, Analytics',
                dateOfBirth: 'missing value',
                linkedinProfileUrl: 'linkedin.com/in/mvong',
                address: 'missing value',
                location: 'Singapore',
                maritalStatus: 'Married'
            },
            positionTitle: 'Liability & Commercial line',
            bestFitRole: 'Digital Growth Lead',
            matchScore: 88,
            roleExplanation: '4 years experience with BBA and Google Ads Expert, drove massive 300% growth in user acquisition.'
        },
        {
            fileId: 'elena_rodriguez_mock',
            fileName: 'Elena_Rodriguez_CV.pdf',
            data: {
                candidateName: 'Elena Rodriguez',
                mobileNo: 'missing value',
                emailId: 'elena.rod@corp.com',
                experience: '12 Years',
                qualification: 'MBA',
                specialisation: 'Strategy',
                certification: 'PMP',
                currentCompany: 'Global FinCorp',
                currentDesignation: 'Operations Director',
                achievement: 'Restructured LATAM division',
                languagesKnown: 'Spanish, English',
                skills: 'Management, Finance',
                dateOfBirth: '08/11/1985',
                linkedinProfileUrl: 'missing value',
                address: 'Calle Mayor 12',
                location: 'Madrid',
                maritalStatus: 'missing value'
            },
            positionTitle: 'EB Claim - Support',
            bestFitRole: 'Operations Director',
            matchScore: 92,
            roleExplanation: '12 years senior management with MBA and PMP, restructured full business divisions.'
        }
    ],
    provider: 'default',  // default, cerebras, openai, openrouter, custom
    apiKey: '',
    endpointUrl: '',
    modelName: '',
    forceJson: true,
    isProcessing: false
};

// Global chart instances
let hrCharts = {
    timeSaved: null,
    expDist: null,
    specDist: null,
    scorePolygon: null
};

// Document ready entry
document.addEventListener('DOMContentLoaded', () => {
    // 1a. Load saved optional BYOK API settings
    loadSettings();

    // 1b. Initialize Recruitment Campaign Job Dropdowns
    populateJobDropdowns();

    // 2. Render Spreadsheet grid
    renderSpreadsheet();

    // 3. Initialize visual dashboards and Charts
    initializeCharts();
    updateDashboardMetrics();

    // 4. Initialize drag and drop
    setupUploader();

    // 5. Populate candidate email dropdown
    populateEmailCandidateDropdown();
});

// Dynamic Recruitment Campaign Dropdown Handlers
function populateJobDropdowns() {
    const posSelect = document.getElementById('campaign-position-select');
    if (!posSelect) return;
    
    posSelect.innerHTML = '';
    
    // Add Auto-Match option for mixed CV folders
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = '🤖 Auto-Match via AI Semantic Fit (Mixed CVs)';
    if (appState.selectedPosition === 'auto') autoOpt.selected = true;
    posSelect.appendChild(autoOpt);
    
    Object.keys(appState.jobPositions).forEach(pos => {
        const opt = document.createElement('option');
        opt.value = pos;
        opt.textContent = pos;
        if (pos === appState.selectedPosition) opt.selected = true;
        posSelect.appendChild(opt);
    });
    
    populateLocationDropdown();
}

function populateLocationDropdown() {
    const posSelect = document.getElementById('campaign-position-select');
    const locSelect = document.getElementById('campaign-location-select');
    if (!posSelect || !locSelect) return;
    
    const selectedPos = posSelect.value;
    appState.selectedPosition = selectedPos;
    
    if (selectedPos === 'auto') {
        locSelect.innerHTML = '<option value="auto">🤖 Dynamic (Based on Candidate Address)</option>';
        appState.selectedLocation = 'auto';
        return;
    }
    
    const locations = appState.jobPositions[selectedPos] || [];
    locSelect.innerHTML = '';
    locations.forEach(loc => {
        const opt = document.createElement('option');
        opt.value = loc;
        opt.textContent = loc;
        if (loc === appState.selectedLocation) opt.selected = true;
        locSelect.appendChild(opt);
    });
    
    if (locations.length > 0) {
        appState.selectedLocation = locSelect.value;
    }
}

function handlePositionSelectionChange() {
    populateLocationDropdown();
}

function handleMasterPositionUpload(files) {
    if (files.length === 0) return;
    const file = files[0];
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            if (rows.length < 2) {
                alert("Master sheet must contain headers 'Position Title' and 'Location'.");
                return;
            }
            
            const headers = rows[0].map(h => String(h).trim().toLowerCase());
            const posIdx = headers.indexOf('position title');
            const locIdx = headers.indexOf('location');
            
            if (posIdx === -1 || locIdx === -1) {
                alert("Required headers 'Position Title' and 'Location' not found in uploaded excel sheet.");
                return;
            }
            
            let newPositions = {};
            let currentPos = '';
            
            for (let i = 1; i < rows.length; i++) {
                const r = rows[i];
                let posVal = r[posIdx] !== undefined && r[posIdx] !== null ? String(r[posIdx]).trim() : '';
                let locVal = r[locIdx] !== undefined && r[locIdx] !== null ? String(r[locIdx]).trim() : '';
                
                if (posVal !== '') {
                    currentPos = posVal;
                }
                
                if (currentPos !== '' && locVal !== '' && locVal.toLowerCase() !== 'nan') {
                    if (!newPositions[currentPos]) {
                        newPositions[currentPos] = [];
                    }
                    if (!newPositions[currentPos].includes(locVal)) {
                        newPositions[currentPos].push(locVal);
                    }
                }
            }
            
            if (Object.keys(newPositions).length === 0) {
                alert("No valid positions or locations parsed from the sheet.");
                return;
            }
            
            appState.jobPositions = newPositions;
            appState.selectedPosition = Object.keys(newPositions)[0];
            appState.selectedLocation = newPositions[appState.selectedPosition][0];
            
            populateJobDropdowns();
            alert("Positions master sheet loaded successfully!");
        } catch (err) {
            console.error("Failed to parse master sheet:", err);
            alert("Failed to load positions master sheet. Please check spreadsheet formatting.");
        }
    };
    reader.readAsArrayBuffer(file);
}

// API Settings (Optional Bring-Your-Own-Key — stored strictly client-side in localStorage)
const PROVIDER_DEFAULTS = {
    default: { endpoint: '', model: '' },
    cerebras: { endpoint: 'https://api.cerebras.ai/v1/chat/completions', model: 'gpt-oss-120b' },
    openai: { endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
    openrouter: { endpoint: 'https://openrouter.ai/api/v1/chat/completions', model: 'meta-llama/llama-3.3-70b-instruct:free' },
    custom: { endpoint: '', model: '' }
};

function loadSettings() {
    try {
        const saved = safeStorage.getItem('reader_ocr_api_settings');
        if (saved) {
            const parsed = JSON.parse(saved);
            appState.provider = parsed.provider || 'default';
            appState.apiKey = parsed.apiKey || '';
            appState.endpointUrl = parsed.endpointUrl || '';
            appState.modelName = parsed.modelName || '';
        }
    } catch (e) {
        console.warn("Could not load saved API settings:", e);
    }
    syncSettingsForm();
    updateAPIStatusUI();
}

function syncSettingsForm() {
    const providerEl = document.getElementById('settings-provider');
    const keyEl = document.getElementById('settings-api-key');
    const endpointEl = document.getElementById('settings-endpoint');
    const modelEl = document.getElementById('settings-model');
    if (!providerEl) return;

    providerEl.value = appState.provider || 'default';
    if (keyEl) keyEl.value = appState.apiKey || '';
    if (endpointEl) endpointEl.value = appState.endpointUrl || '';
    if (modelEl) modelEl.value = appState.modelName || '';
    handleProviderChange(true);
}

function handleProviderChange(keepValues = false) {
    const providerEl = document.getElementById('settings-provider');
    const endpointGroup = document.getElementById('settings-endpoint-group');
    const keyGroup = document.getElementById('settings-key-group');
    const modelGroup = document.getElementById('settings-model-group');
    const endpointEl = document.getElementById('settings-endpoint');
    const modelEl = document.getElementById('settings-model');
    if (!providerEl) return;

    const provider = providerEl.value;
    const isCustomKey = provider !== 'default';

    if (keyGroup) keyGroup.classList.toggle('hidden', !isCustomKey);
    if (modelGroup) modelGroup.classList.toggle('hidden', !isCustomKey);
    if (endpointGroup) endpointGroup.classList.toggle('hidden', provider !== 'custom');

    if (!keepValues && PROVIDER_DEFAULTS[provider]) {
        if (endpointEl && provider !== 'custom') endpointEl.value = PROVIDER_DEFAULTS[provider].endpoint;
        if (modelEl) modelEl.value = PROVIDER_DEFAULTS[provider].model;
    }
}

function saveSettings() {
    const provider = document.getElementById('settings-provider')?.value || 'default';
    const apiKey = (document.getElementById('settings-api-key')?.value || '').trim();
    const customEndpoint = (document.getElementById('settings-endpoint')?.value || '').trim();
    const modelName = (document.getElementById('settings-model')?.value || '').trim();
    const statusMsg = document.getElementById('settings-status-msg');

    if (provider !== 'default' && !apiKey) {
        if (statusMsg) {
            statusMsg.textContent = 'Please enter an API key, or switch back to Default (Zero Config).';
            statusMsg.className = 'text-[11px] font-semibold text-error text-center';
        }
        return;
    }

    const endpointUrl = provider === 'custom'
        ? customEndpoint
        : (PROVIDER_DEFAULTS[provider]?.endpoint || '');

    if (provider === 'custom' && !endpointUrl) {
        if (statusMsg) {
            statusMsg.textContent = 'Please enter a valid API endpoint URL.';
            statusMsg.className = 'text-[11px] font-semibold text-error text-center';
        }
        return;
    }

    appState.provider = provider;
    appState.apiKey = provider === 'default' ? '' : apiKey;
    appState.endpointUrl = endpointUrl;
    appState.modelName = modelName || PROVIDER_DEFAULTS[provider]?.model || '';

    safeStorage.setItem('reader_ocr_api_settings', JSON.stringify({
        provider: appState.provider,
        apiKey: appState.apiKey,
        endpointUrl: appState.endpointUrl,
        modelName: appState.modelName
    }));

    updateAPIStatusUI();
    if (statusMsg) {
        statusMsg.textContent = provider === 'default'
            ? 'Switched to Zero-Config default mode.'
            : 'API settings saved locally in your browser.';
        statusMsg.className = 'text-[11px] font-semibold text-secondary text-center';
    }
    setTimeout(() => toggleSettingsModal(), 600);
}

function clearSettings() {
    appState.provider = 'default';
    appState.apiKey = '';
    appState.endpointUrl = '';
    appState.modelName = '';
    safeStorage.removeItem('reader_ocr_api_settings');
    syncSettingsForm();
    updateAPIStatusUI();
    const statusMsg = document.getElementById('settings-status-msg');
    if (statusMsg) {
        statusMsg.textContent = 'Custom API key cleared. Using Zero-Config default.';
        statusMsg.className = 'text-[11px] font-semibold text-secondary text-center';
    }
}

function toggleSettingsModal() {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    const willOpen = modal.classList.contains('hidden');
    if (willOpen) {
        syncSettingsForm();
        const statusMsg = document.getElementById('settings-status-msg');
        if (statusMsg) statusMsg.classList.add('hidden');
    }
    modal.classList.toggle('hidden');
}

function toggleApiKeyVisibility() {
    const keyEl = document.getElementById('settings-api-key');
    const eyeEl = document.getElementById('settings-key-eye');
    if (!keyEl || !eyeEl) return;
    if (keyEl.type === 'password') {
        keyEl.type = 'text';
        eyeEl.textContent = 'visibility_off';
    } else {
        keyEl.type = 'password';
        eyeEl.textContent = 'visibility';
    }
}

function syncOpenRouterModel() {}
function fetchLiveOpenRouterFreeModels() {}

function updateAPIStatusUI() {
    const pillText = document.getElementById('api-status-text');
    if (!pillText) return;
    if (appState.provider && appState.provider !== 'default' && appState.apiKey) {
        pillText.textContent = 'Custom Key';
    } else {
        pillText.textContent = 'Breathing';
    }
}

// Call user-configured custom OpenAI-compatible provider directly from the browser
async function callCustomProviderAI(promptText, forceJson = false) {
    if (!appState.provider || appState.provider === 'default' || !appState.apiKey) {
        return null;
    }
    const endpoint = appState.endpointUrl || PROVIDER_DEFAULTS[appState.provider]?.endpoint;
    const model = appState.modelName || PROVIDER_DEFAULTS[appState.provider]?.model;
    if (!endpoint || !model) {
        throw new Error('Custom API endpoint or model is missing.');
    }

    const body = {
        model: model,
        messages: [{ role: 'user', content: promptText }]
    };
    if (forceJson) {
        body.response_format = { type: 'json_object' };
    }

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${appState.apiKey}`
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Custom API (${appState.provider}) returned status ${response.status}: ${errText}`);
    }

    const resJson = await response.json();
    const content = resJson?.choices?.[0]?.message?.content;
    if (!content) {
        throw new Error(`Invalid response structure from custom provider (${appState.provider}).`);
    }
    return content;
}

// Uploader setup
function setupUploader() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('drag-zone-active');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('drag-zone-active');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        handleSelectedFiles(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', (e) => {
        handleSelectedFiles(e.target.files);
    });
}

function handleSelectedFiles(fileList) {
    if (appState.isProcessing) {
        alert("Wait until the current batch processing completes before adding more files.");
        return;
    }

    const validFiles = Array.from(fileList).filter(file => {
        const ext = file.name.split('.').pop().toLowerCase();
        return ext === 'pdf' || ext === 'docx';
    });

    if (validFiles.length === 0) {
        alert("Please upload valid files only (.pdf and .docx documents).");
        return;
    }

    if (appState.files.length + validFiles.length > 10) {
        alert("Batch limit constraint: Maximum of 10 CVs can be processed per batch.");
        return;
    }

    validFiles.forEach(file => {
        if (appState.files.some(f => f.name === file.name && f.size === file.size)) return;
        
        appState.files.push({
            fileObj: file,
            name: file.name,
            size: formatBytes(file.size),
            ext: file.name.split('.').pop().toUpperCase(),
            status: 'Queued',
            extractedData: null,
            error: null
        });
    });

    document.getElementById('queue-container').classList.remove('hidden');
    renderQueue();
    calculateStats();
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function renderQueue() {
    const queueList = document.getElementById('queue-list');
    queueList.innerHTML = '';

    if (appState.files.length === 0) {
        queueList.innerHTML = `
            <div class="text-center py-4 text-slate-400 text-xs font-poppins">
                <span>No files in the active queue</span>
            </div>
        `;
        return;
    }

    appState.files.forEach((file, index) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = "flex items-center justify-between bg-surface p-3.5 rounded-xl border border-outline-variant/10 shadow-sm";
        
        const fileIcon = file.ext === 'PDF' ? 'picture_as_pdf' : 'description';
        const iconColor = file.ext === 'PDF' ? 'text-red-500' : 'text-blue-500';

        let statusText = '';
        let statusColor = 'text-slate-500';
        if (file.status === 'Queued') {
            statusText = 'Queued';
        } else if (file.status === 'Parsing Text') {
            statusText = 'Parsing Document...';
            statusColor = 'text-sky-600 font-bold';
        } else if (file.status === 'AI Extracting') {
            statusText = 'AI Extracting & Mapping...';
            statusColor = 'text-secondary font-bold';
        } else if (file.status.startsWith('Retry')) {
            statusText = file.status;
            statusColor = 'text-amber-600 font-bold animate-pulse';
        } else if (file.status === 'Complete') {
            statusText = 'Complete';
            statusColor = 'text-green-600 font-bold';
        } else if (file.status === 'Error') {
            statusText = 'Error: ' + (file.error || 'Extraction failed');
            statusColor = 'text-error font-bold text-[10px] break-words block';
        }

        itemDiv.innerHTML = `
            <div class="flex items-center gap-3 w-1/2">
                <span class="material-symbols-outlined ${iconColor}">${fileIcon}</span>
                <div class="truncate">
                    <p class="font-bold-poppins text-xs text-primary truncate" title="${file.name}">${file.name}</p>
                    <p class="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">${file.size} • ${file.ext}</p>
                </div>
            </div>
            <div class="text-right w-1/2 pl-2">
                <span class="text-[10px] uppercase tracking-wider font-bold ${statusColor}">${statusText}</span>
            </div>
        `;
        queueList.appendChild(itemDiv);
    });
}

function clearBatch() {
    if (appState.isProcessing) return;
    appState.files = [];
    appState.parsedRecords = [];
    safeStorage.removeItem('readerocr_records_backup');
    
    document.getElementById('queue-container').classList.add('hidden');
    
    renderQueue();
    renderSpreadsheet();
    updateDashboardMetrics();
    calculateStats();
    populateEmailCandidateDropdown();
}

function clearHistory() {
    if (appState.isProcessing) return;
    appState.parsedRecords = [];
    safeStorage.removeItem('readerocr_records_backup');
    renderSpreadsheet();
    updateDashboardMetrics();
    calculateStats();
    populateEmailCandidateDropdown();
}

function buildCognitivePrompt(cvText) {
    const bestFitRoleDesc = appState.selectedPosition === 'auto'
        ? `The best matching target job title selected strictly from this available campaign list: [${Object.keys(appState.jobPositions).join(', ')}]. If none of these match, determine the closest title.`
        : "A standardized job title that candidate is best fit for, based on skills/experience (e.g. Senior Software Engineer, Operations Manager)";

    const schemaJsonObj = {
        candidateName: "Name of the candidate",
        mobileNo: "Mobile number, return 'missing value' if not found",
        emailId: "Email address, return 'missing value' if not found",
        experience: "Work experience or total years, return 'missing value' if not found",
        qualification: "Higher education qualification, return 'missing value' if not found",
        specialisation: "Academic specialisation or stream, return 'missing value' if not found",
        certification: "Professional certificates separated by comma, return 'missing value' if not found",
        currentCompany: "Current employer company, return 'missing value' if not found",
        currentDesignation: "Current designation, return 'missing value' if not found",
        achievement: "Major achievements, return 'missing value' if not found",
        languagesKnown: "Languages candidate knows, return 'missing value' if not found",
        skills: "List of technical or core skills separated by comma, return 'missing value' if not found",
        dateOfBirth: "Date of birth, return 'missing value' if not found",
        linkedinProfileUrl: "Absolute LinkedIn Profile URL starting with https://. Pull it extremely accurately. Return 'missing value' if not found.",
        address: "Mailing address, return 'missing value' if not found",
        location: "City/state location, return 'missing value' if not found",
        maritalStatus: "Marital status, return 'missing value' if not found",
        bestFitRole: bestFitRoleDesc,
        matchScore: "An integer from 0 to 100 based on their competency score for this best fit role",
        roleExplanation: "A clean 1-sentence explanation summary of why they fit this role"
    };

    return `You are an expert HR data parsing assistant. Extract candidate profile details from the raw CV text.
You MUST map extracted details precisely to the following JSON structure. If any field is not found, fill it EXACTLY with "missing value".

${JSON.stringify(schemaJsonObj, null, 2)}

EXTRACTED LINKEDIN URL RULE: 
- Search contact details, footers, headers for the candidate's personal LinkedIn URL.
- It MUST be a valid absolute URL starting with "https://". If not present, return "missing value".

RAW CV TEXT TO ANALYZE:
=======================================
${cvText}
=======================================

Return ONLY the parsed JSON object matching the exact keys provided. Do not include markdown code block syntax (like \`\`\`json). Return raw valid stringified JSON only.`;
}

function cleanAndParseJSON(textResult) {
    let cleanText = textResult.trim();
    const jsonMatch = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) cleanText = jsonMatch[1].trim();
    return JSON.parse(cleanText);
}

// Universal API Router Client (BYOK Custom Key if configured, else Puter AI keyless direct fetch, else Vercel Cerebras Proxy)
async function callGatewayAI(cvText) {
    const promptText = buildCognitivePrompt(cvText);

    // 0. If user entered a custom API key in Settings, use it directly first
    if (appState.provider && appState.provider !== 'default' && appState.apiKey) {
        try {
            console.log(`[Custom API: ${appState.provider}] Attempting direct extraction...`);
            const customContent = await callCustomProviderAI(promptText, true);
            if (customContent) {
                return cleanAndParseJSON(customContent);
            }
        } catch (customErr) {
            console.warn(`[Custom API: ${appState.provider}] Failed, falling back to zero-config chain.`, customErr);
        }
    }

    // 1. Try Primary: Puter AI keyless direct client-side fetch
    try {
        console.log("[Puter Direct] Attempting primary direct fetch extraction...");
        const puterResponse = await fetch("https://api.puter.com/puterai/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    {
                        role: "user",
                        content: promptText
                    }
                ]
            })
        });

        if (!puterResponse.ok) {
            throw new Error(`Puter Direct API returned status ${puterResponse.status}`);
        }

        const resJson = await puterResponse.json();
        if (resJson && resJson.choices && resJson.choices[0] && resJson.choices[0].message && resJson.choices[0].message.content) {
            const resultText = resJson.choices[0].message.content;
            const parsedData = cleanAndParseJSON(resultText);
            console.log("[Puter Direct] Primary extraction successful!");
            return parsedData;
        } else {
            throw new Error("Invalid response structure from Puter Direct API");
        }
    } catch (puterErr) {
        console.warn("[Puter Direct] Primary extraction failed, falling back to Cerebras proxy. Error:", puterErr);
    }

    // 2. Try Fallback: Cerebras Secure Vercel Proxy
    console.log("[Cerebras Proxy] Executing fallback extraction...");
    const response = await fetch('/api/parse', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            cvText: cvText,
            selectedPosition: appState.selectedPosition,
            jobPositions: appState.jobPositions
        })
    });

    if (!response.ok) {
        let errMsg = "API call failed";
        try {
            const errJson = await response.json();
            errMsg = errJson.error || errMsg;
        } catch (e) {
            errMsg = await response.text();
        }
        throw new Error(`Cerebras API Proxy returned error: ${errMsg}`);
    }

    const resJson = await response.json();
    return resJson;
}


// Gateway Wrapper with Retries
async function callGatewayAIWithRetry(fileItem, cvText, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await callGatewayAI(cvText);
        } catch (error) {
            if (attempt === maxRetries) throw error;
            
            const backoff = Math.pow(2, attempt) * 1000;
            console.warn(`[RETRY] Attempt ${attempt}/${maxRetries} failed for file ${fileItem.name}: ${error.message}. Retrying in ${backoff}ms...`);
            
            fileItem.status = `Retry ${attempt}/${maxRetries} (${backoff / 1000}s)`;
            renderQueue();
            
            await new Promise(r => setTimeout(r, backoff));
        }
    }
}

// Normalizer and validator (Validates both 17 columns and cognitive V3 shortlisting details)
function validateAndCleanExtractedData(fileName, rawExtractedData) {
    const expectedKeys = [
        'candidateName', 'mobileNo', 'emailId', 'experience', 'qualification',
        'specialisation', 'certification', 'currentCompany', 'currentDesignation',
        'achievement', 'languagesKnown', 'skills', 'dateOfBirth',
        'linkedinProfileUrl', 'address', 'location', 'maritalStatus'
    ];
    
    let validatedData = {};
    let missingFieldsList = [];

    expectedKeys.forEach(key => {
        let matchedKey = Object.keys(rawExtractedData).find(k => k.toLowerCase() === key.toLowerCase());
        
        if (matchedKey && rawExtractedData[matchedKey] !== undefined && rawExtractedData[matchedKey] !== null) {
            let val = String(rawExtractedData[matchedKey]).trim();
            if (val === '' || val.toLowerCase() === 'n/a' || val.toLowerCase() === 'none') {
                validatedData[key] = 'missing value';
                missingFieldsList.push(key);
            } else {
                validatedData[key] = val;
            }
        } else {
            validatedData[key] = 'missing value';
            missingFieldsList.push(key);
        }
    });

    // Extract the V3 cognitive shortlisting values
    let bestFitRole = 'Standard Pipeline Candidate';
    let matchedRoleKey = Object.keys(rawExtractedData).find(k => k.toLowerCase() === 'bestfitrole');
    if (matchedRoleKey && rawExtractedData[matchedRoleKey]) {
        bestFitRole = String(rawExtractedData[matchedRoleKey]).trim();
    }

    let matchScore = 70;
    let matchedScoreKey = Object.keys(rawExtractedData).find(k => k.toLowerCase() === 'matchscore');
    if (matchedScoreKey && rawExtractedData[matchedScoreKey] !== undefined) {
        let parsedVal = parseInt(rawExtractedData[matchedScoreKey]);
        if (!isNaN(parsedVal)) matchScore = parsedVal;
    }

    let roleExplanation = 'No priority profile summary available.';
    let matchedExplanationKey = Object.keys(rawExtractedData).find(k => k.toLowerCase() === 'roleexplanation');
    if (matchedExplanationKey && rawExtractedData[matchedExplanationKey]) {
        roleExplanation = String(rawExtractedData[matchedExplanationKey]).trim();
    }

    if (missingFieldsList.length > 0) {
        console.warn(`[VALIDATION WARNING] parsed file "${fileName}" has ${missingFieldsList.length} missing fields:`, missingFieldsList);
    }
    
    return {
        data: validatedData,
        bestFitRole: bestFitRole,
        matchScore: matchScore,
        roleExplanation: roleExplanation
    };
}

// BATCH QUEUE PROCESSOR
async function startBatchProcessing() {
    if (appState.files.length === 0) {
        alert("Upload or drop at least one CV document file to process.");
        return;
    }



    appState.isProcessing = true;
    document.getElementById('btn-extract').disabled = true;
    document.getElementById('btn-extract').classList.add('opacity-50');

    // Wipe out Figma mock records if first processing batch run to prevent clutter
    if (appState.parsedRecords.some(r => r.fileId.includes('_mock'))) {
        appState.parsedRecords = appState.parsedRecords.filter(r => !r.fileId.includes('_mock'));
    }

    for (let i = 0; i < appState.files.length; i++) {
        let item = appState.files[i];
        if (item.status === 'Complete') continue;

        try {
            item.status = 'Parsing Text';
            renderQueue();

            // 1. Client side file parsing
            const rawText = await extractFileText(item.fileObj, item.ext);
            
            item.status = 'AI Extracting';
            renderQueue();

            // 2. Query LLM Router
            const rawStructuredJson = await callGatewayAIWithRetry(item, rawText);

            // 3. Strict Schema Validation & Data normalizer
            const cleanedStructuredObj = validateAndCleanExtractedData(item.name, rawStructuredJson);

            item.status = 'Complete';
            item.extractedData = cleanedStructuredObj.data;

            const selectedPos = document.getElementById('campaign-position-select').value;
            const selectedLoc = document.getElementById('campaign-location-select').value;
            
            let finalPos = selectedPos;
            let finalLoc = selectedLoc;
            
            if (selectedPos === 'auto') {
                const matchedPos = cleanedStructuredObj.bestFitRole;
                const posKeys = Object.keys(appState.jobPositions);
                const matchedKey = posKeys.find(p => p.toLowerCase().trim() === matchedPos.toLowerCase().trim());
                
                if (matchedKey) {
                    finalPos = matchedKey;
                    // If address is missing, assign the default location for that position
                    if (cleanedStructuredObj.data.location === 'missing value' || cleanedStructuredObj.data.location === '') {
                        finalLoc = appState.jobPositions[matchedKey][0];
                    } else {
                        finalLoc = cleanedStructuredObj.data.location;
                    }
                } else {
                    // Try substring match fallback
                    const substrKey = posKeys.find(p => matchedPos.toLowerCase().includes(p.toLowerCase()) || p.toLowerCase().includes(matchedPos.toLowerCase()));
                    if (substrKey) {
                        finalPos = substrKey;
                        finalLoc = appState.jobPositions[substrKey][0];
                    } else {
                        finalPos = 'Standard Pipeline Candidate';
                        finalLoc = cleanedStructuredObj.data.location;
                    }
                }
            }
            
            appState.parsedRecords.push({
                fileId: item.name + '_' + Date.now(),
                fileName: item.name,
                data: {
                    ...cleanedStructuredObj.data,
                    location: finalLoc !== 'auto' && finalLoc !== '' ? finalLoc : cleanedStructuredObj.data.location
                },
                bestFitRole: cleanedStructuredObj.bestFitRole,
                matchScore: cleanedStructuredObj.matchScore,
                roleExplanation: cleanedStructuredObj.roleExplanation,
                positionTitle: finalPos
            });

            renderQueue();
            calculateStats();
            renderSpreadsheet();
            updateDashboardMetrics();
            populateEmailCandidateDropdown();

            // 4. Rate limiting safety buffer timer
            if (i < appState.files.length - 1) {
                await runRateLimitTimer(4500);
            }

        } catch (err) {
            console.error("Extraction error for file: " + item.name, err);
            item.status = 'Error';
            item.error = err.message;
            renderQueue();
            calculateStats();
        }
    }

    appState.isProcessing = false;
    document.getElementById('btn-extract').disabled = false;
    document.getElementById('btn-extract').classList.remove('opacity-50');
}

function runRateLimitTimer(ms) {
    return new Promise(resolve => {
        const timerBadge = document.getElementById('rate-limit-badge');
        const timerText = document.getElementById('rate-limit-timer-text');
        timerBadge.classList.remove('hidden');
        
        let secondsLeft = (ms / 1000).toFixed(1);
        timerText.textContent = `Delaying for rate-limit (${secondsLeft}s)...`;

        const interval = setInterval(() => {
            secondsLeft = (secondsLeft - 0.5).toFixed(1);
            if (secondsLeft <= 0) {
                clearInterval(interval);
                timerBadge.classList.add('hidden');
                resolve();
            } else {
                timerText.textContent = `Delaying for rate-limit (${secondsLeft}s)...`;
            }
        }, 500);
    });
}

function extractFileText(file, extension) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = async (e) => {
            const arrayBuffer = e.target.result;

            if (extension === 'PDF') {
                try {
                    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                    let fullText = '';
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const textContent = await page.getTextContent();
                        const pageText = textContent.items.map(item => item.str).join(' ');
                        fullText += pageText + '\n';
                    }
                    resolve(fullText);
                } catch (err) {
                    reject(new Error("PDF text extraction failed: " + err.message));
                }
            } else if (extension === 'DOCX') {
                try {
                    const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
                    resolve(result.value);
                } catch (err) {
                    reject(new Error("Word document text extraction failed: " + err.message));
                }
            } else {
                reject(new Error("Unsupported file extension."));
            }
        };

        reader.onerror = () => reject(new Error("FileReader failed to load file bytes."));
        reader.readAsArrayBuffer(file);
    });
}

// UI Spreadsheet table renderer
function renderSpreadsheet() {
    const tbody = document.getElementById('spreadsheet-table-body');
    tbody.innerHTML = '';

    if (appState.parsedRecords.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="18" class="py-24 text-center text-slate-400 font-poppins">
                    <div class="flex flex-col items-center gap-2">
                        <span class="material-symbols-outlined text-[32px] text-slate-300">database_backup</span>
                        <p class="font-bold text-sm">Spreadsheet Empty</p>
                        <p class="text-[10px] text-slate-400">Process resumes above to construct candidate rows</p>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('btn-export-excel').disabled = true;
        document.getElementById('btn-export-excel').classList.add('opacity-50');
        return;
    }

    document.getElementById('btn-export-excel').disabled = false;
    document.getElementById('btn-export-excel').classList.remove('opacity-50');

    appState.parsedRecords.forEach((record, rIndex) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-surface-container-lowest transition-colors group border-b border-outline-variant/10";

        const keysMapping = [
            'candidateName', 'mobileNo', 'emailId', 'experience', 'qualification',
            'specialisation', 'certification', 'currentCompany', 'currentDesignation',
            'achievement', 'languagesKnown', 'skills', 'dateOfBirth',
            'linkedinProfileUrl', 'address', 'location', 'maritalStatus', 'positionTitle'
        ];

        keysMapping.forEach(key => {
            const td = document.createElement('td');
            td.className = "py-6 px-6 text-sm text-on-surface-variant editable-cell truncate max-w-[220px]";
            td.contentEditable = "true";
            
            const cellValue = record.data[key] || 'missing value';
            td.textContent = cellValue;

            if (cellValue === 'missing value') {
                td.innerHTML = `<span class="italic text-on-surface-variant/40">missing value</span>`;
            }

            if (key === 'linkedinProfileUrl' && cellValue !== 'missing value') {
                const targetUrl = cellValue.startsWith('http') ? cellValue : 'https://' + cellValue;
                td.innerHTML = `<a href="${targetUrl}" target="_blank" class="text-secondary hover:underline cursor-pointer font-semibold">${cellValue}</a>`;
                td.contentEditable = "false";
            }

            td.addEventListener('blur', () => {
                let updatedText = td.textContent.trim();
                if (updatedText === '') {
                    updatedText = 'missing value';
                    td.innerHTML = `<span class="italic text-on-surface-variant/40">missing value</span>`;
                }
                
                record.data[key] = updatedText;
                calculateStats();
                updateDashboardMetrics();
            });

            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });
}

function calculateStats() {
    const rowCount = appState.parsedRecords.length;
    document.getElementById('spreadsheet-row-counter').textContent = `Rows: ${rowCount} | Columns: 18`;
}

// ----------------------------------------------------
// V3 ADVANCED ANALYTICS & CHART.JS INITIALIZATIONS
// ----------------------------------------------------

function initializeCharts() {
    const ctxExp = document.getElementById('experienceChart').getContext('2d');

    // Chart.js default fonts configuration
    Chart.defaults.font.family = "'Poppins', sans-serif";
    Chart.defaults.font.size = 11;

    // Custom inline plugin to draw numbers on top of vertical bars
    const drawValuesOnTopPlugin = {
        id: 'drawValuesOnTop',
        afterDatasetsDraw(chart) {
            const { ctx } = chart;
            chart.data.datasets.forEach((dataset, datasetIndex) => {
                const meta = chart.getDatasetMeta(datasetIndex);
                meta.data.forEach((bar, index) => {
                    const val = dataset.data[index];
                    if (val !== undefined && val !== null) {
                        ctx.save();
                        ctx.fillStyle = '#45464d'; // Slate dark grey
                        ctx.font = 'bold 12px Poppins, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'bottom';
                        // Draw 6px above the top of the vertical bar
                        ctx.fillText(val, bar.x, bar.y - 6);
                        ctx.restore();
                    }
                });
            });
        }
    };

    // Beautiful multicolor bar chart palette with lighter, elegant, premium opacities
    const cohortColors = [
        'rgba(0, 109, 91, 0.7)',   // Lighter Emerald Green
        'rgba(33, 112, 228, 0.7)',  // Lighter Ocean Blue
        'rgba(245, 158, 11, 0.7)',  // Lighter Amber Yellow
        'rgba(168, 85, 247, 0.7)',  // Lighter Royal Purple
        'rgba(236, 72, 153, 0.7)'   // Lighter Vibrant Pink
    ];
    const cohortBorders = [
        'rgba(0, 109, 91, 0.9)',
        'rgba(33, 112, 228, 0.9)',
        'rgba(245, 158, 11, 0.9)',
        'rgba(168, 85, 247, 0.9)',
        'rgba(236, 72, 153, 0.9)'
    ];

    // Experience Histogram (Vertical Bar Chart with thin, elegant, light bars & values drawn on top)
    hrCharts.expDist = new Chart(ctxExp, {
        type: 'bar',
        data: {
            labels: ['Entry (0-2y)', 'Junior (2-5y)', 'Mid (5-8y)', 'Senior (8-12y)', 'Director (12y+)'],
            datasets: [{
                label: 'Number of Candidates',
                data: [0, 0, 0, 0, 0], // Dynamically populated during init
                backgroundColor: cohortColors,
                borderColor: cohortBorders,
                borderWidth: 1.2,
                borderRadius: 4,
                barThickness: 24,     // Elegant, thin, light vertical bars
                maxBarThickness: 28
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => ` ${ctx.raw} Candidate${ctx.raw !== 1 ? 's' : ''}`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: '#94a3b8',
                        font: { size: 11 },
                        callback: (v) => Number.isInteger(v) ? v : ''
                    },
                    grid: { color: 'rgba(0,0,0,0.045)', drawBorder: false }
                },
                x: {
                    ticks: {
                        color: '#475569',
                        font: { size: 10, weight: 'bold' },
                        maxRotation: 0
                    },
                    grid: { display: false }
                }
            },
            layout: { padding: { top: 24 } }
        },
        plugins: [drawValuesOnTopPlugin]
    });
}

function updateChartsVisual(records) {
    if (!hrCharts.expDist) return;

    // Update Experience Histogram
    let expBuckets = [0, 0, 0, 0, 0]; // Entry (0-2y), Junior (2-5y), Mid (5-8y), Senior (8-12y), Director (12y+)
    records.forEach(r => {
        let expStr = String(r.data.experience || '').toLowerCase();
        let expVal = parseFloat(expStr.replace(/[^0-9.]/g, ''));
        if (isNaN(expVal)) expVal = 0;

        if (expVal <= 2) expBuckets[0]++;
        else if (expVal <= 5) expBuckets[1]++;
        else if (expVal <= 8) expBuckets[2]++;
        else if (expVal <= 12) expBuckets[3]++;
        else expBuckets[4]++;
    });
    hrCharts.expDist.data.datasets[0].data = expBuckets;
    hrCharts.expDist.update();
}

function updateDashboardMetrics() {
    const records = appState.parsedRecords;
    const totalCount = records.length;
    
    // HR saves exactly 20 minutes per resume mapped
    const totalMinutesSaved = totalCount * 20;
    const hrs = Math.floor(totalMinutesSaved / 60);
    const mins = totalMinutesSaved % 60;
    
    document.getElementById('kpi-time-saved').textContent = `${hrs}h ${mins}m`;
    document.getElementById('kpi-pipeline').textContent = `${totalCount} Candidate${totalCount === 1 ? '' : 's'}`;

    let avgScore = 0;
    let eliteCount = 0;
    if (totalCount > 0) {
        const sum = records.reduce((acc, r) => acc + (r.matchScore || 70), 0);
        avgScore = Math.round(sum / totalCount);
        eliteCount = records.filter(r => r.matchScore >= 80).length;
    }

    document.getElementById('kpi-avg-score').textContent = `${avgScore}%`;
    document.getElementById('kpi-shortlist').textContent = `${eliteCount} Call-Ready`;

    // Update Priority Shortlist Call-List Cards
    const cardsContainer = document.getElementById('top-shortlist-cards');
    cardsContainer.innerHTML = '';

    if (totalCount === 0) {
        cardsContainer.innerHTML = `
            <div class="col-span-3 text-center py-6 text-slate-400 text-xs font-semibold">
                No active records. Parse CVs to construct ranked recommendations.
            </div>
        `;
        return;
    }

    // Sort candidates by matchScore descending
    const sortedCandidates = [...records].sort((a, b) => b.matchScore - a.matchScore);
    const topThree = sortedCandidates.slice(0, 3);

    topThree.forEach((cand, idx) => {
        const cardDiv = document.createElement('div');
        cardDiv.className = "bg-white p-5 rounded-2xl border border-outline-variant/10 shadow-sm relative flex flex-col hover:-translate-y-1 transition-all duration-300";
        
        let scoreBg = 'bg-green-50 text-green-700 border-green-200';
        if (cand.matchScore < 80) scoreBg = 'bg-amber-50 text-amber-700 border-amber-200';
        if (cand.matchScore < 60) scoreBg = 'bg-red-50 text-red-700 border-red-200';

        cardDiv.innerHTML = `
            <div class="flex justify-between items-start mb-3">
                <span class="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 font-poppins">Priority Rank #${idx + 1}</span>
                <span class="text-xs font-bold px-2.5 py-1 rounded-full border ${scoreBg}">${cand.matchScore}% Match</span>
            </div>
            <h4 class="font-bold-poppins text-sm text-primary mb-0.5">${cand.data.candidateName || 'Unknown Candidate'}</h4>
            <p class="text-[10px] font-bold text-secondary uppercase tracking-wider mb-2.5">${cand.positionTitle || cand.bestFitRole || 'Standard Candidate'}</p>
            <p class="text-[11px] text-slate-500 leading-normal italic font-medium">&ldquo;${cand.roleExplanation || 'No fit explanation extracted.'}&rdquo;</p>
        `;
        cardsContainer.appendChild(cardDiv);
    });

    // Update Chart.js visuals
    updateChartsVisual(records);
}



// ----------------------------------------------------
// V3 ADVANCED PDF EXECUTIVE REPORT COMPILER
// ----------------------------------------------------

async function downloadCSuitePDFReport() {
    const records = appState.parsedRecords;
    if (records.length === 0) {
        alert("Parse at least one CV record to generate a C-Suite executive report.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // ---- PAGE 1: Cover & Intelligence Matching Table ----
    doc.setFillColor(0, 109, 91);
    doc.rect(0, 0, pageWidth, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("READER OCR - EXECUTIVE SHORTLIST REPORT", 15, 18);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 15, 40);
    doc.text(`Total Candidates Processed: ${records.length}`, 15, 47);

    const minutesSaved = records.length * 20;
    const h = Math.floor(minutesSaved / 60), m = minutesSaved % 60;
    doc.text(`Automated HR Time Saved: ${h}h ${m}m  (@ 20 mins / resume)`, 15, 54);

    // Section Header (No Emoji!)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text("INTELLIGENCE MATCHING - TOP 1 CANDIDATE PER RECOMMENDED ROLE", 15, 66);

    // Group records by bestFitRole, pick top matchScore per group
    const byJobTitle = {};
    records.forEach(r => {
        const title = (r.bestFitRole || r.positionTitle || 'General Pipeline').trim();
        if (!byJobTitle[title] || r.matchScore > byJobTitle[title].matchScore) {
            byJobTitle[title] = r;
        }
    });
    const topPerJobTitle = Object.entries(byJobTitle).sort((a, b) => b[1].matchScore - a[1].matchScore);

    // Table header
    let yStart = 73;
    doc.setFillColor(236, 238, 240);
    doc.rect(15, yStart, pageWidth - 30, 8, 'F');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "bold");
    doc.text("Job Title", 18, yStart + 5.5);
    doc.text("Candidate Name", 68, yStart + 5.5);
    doc.text("Score", 118, yStart + 5.5);
    doc.text("Fit Summary", 133, yStart + 5.5);
    yStart += 8;

    topPerJobTitle.forEach(([title, cand]) => {
        if (yStart > pageHeight - 30) return;
        const rowH = 14;
        doc.setFillColor(255, 255, 255);
        doc.rect(15, yStart, pageWidth - 30, rowH, 'F');
        doc.setDrawColor(220, 220, 220);
        doc.line(15, yStart + rowH, pageWidth - 15, yStart + rowH);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 109, 91);
        const titleLines = doc.splitTextToSize(title, 47);
        doc.text(titleLines, 18, yStart + 5.5);

        doc.setTextColor(0, 0, 0);
        doc.text(cand.data.candidateName || 'Unknown', 68, yStart + 5.5);

        const scoreColor = cand.matchScore >= 80 ? [0, 109, 91] : [200, 100, 0];
        doc.setTextColor(...scoreColor);
        doc.text(`${cand.matchScore}%`, 118, yStart + 5.5);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(90, 90, 90);
        const summaryLines = doc.splitTextToSize(cand.roleExplanation || '-', 58);
        doc.text(summaryLines[0] || '', 133, yStart + 5.5);

        yStart += rowH;
    });

    // Page 1 footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(7);
    doc.text("Reader OCR - Automated CV Intelligence Report", 15, pageHeight - 10);
    doc.text("Page 1 of 2", pageWidth - 25, pageHeight - 10);

    // ---- PAGE 2: Experience Cohort Summary Table + Observations ----
    doc.addPage();
    doc.setFillColor(0, 109, 91);
    doc.rect(0, 0, pageWidth, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("PIPELINE EXPERIENCE DISTRIBUTION SUMMARY", 15, 18);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Candidate experience cohort breakdown derived from parsed CV data.", 15, 36);

    // Build cohort counts
    const cohortLabels = ['Entry (0-2y)', 'Junior (2-5y)', 'Mid (5-8y)', 'Senior (8-12y)', 'Director (12y+)'];
    const cohortColors_pdf = [[0,109,91],[33,112,228],[245,158,11],[168,85,247],[236,72,153]];
    let expBuckets = [0, 0, 0, 0, 0];
    records.forEach(r => {
        let expVal = parseFloat(String(r.data.experience || '0').replace(/[^0-9.]/g, ''));
        if (isNaN(expVal)) expVal = 0;
        if (expVal <= 2) expBuckets[0]++;
        else if (expVal <= 5) expBuckets[1]++;
        else if (expVal <= 8) expBuckets[2]++;
        else if (expVal <= 12) expBuckets[3]++;
        else expBuckets[4]++;
    });

    // Draw experience summary as a clean table (no canvas needed)
    let tY = 45;
    // Table header
    doc.setFillColor(236, 238, 240);
    doc.rect(15, tY, pageWidth - 30, 9, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    doc.text("Experience Band", 20, tY + 6);
    doc.text("Candidates", 90, tY + 6);
    doc.text("% of Pool", 130, tY + 6);
    doc.text("Status", 165, tY + 6);
    tY += 9;

    cohortLabels.forEach((label, i) => {
        const count = expBuckets[i];
        const pct = records.length > 0 ? Math.round((count / records.length) * 100) : 0;
        const status = count === 0 ? 'No candidates' : count >= 3 ? 'High density' : 'Active';
        const [r, g, b] = cohortColors_pdf[i];

        const rowBg = i % 2 === 0 ? [252, 252, 252] : [246, 248, 250];
        doc.setFillColor(...rowBg);
        doc.rect(15, tY, pageWidth - 30, 10, 'F');
        doc.setDrawColor(220, 222, 224);
        doc.line(15, tY + 10, pageWidth - 15, tY + 10);

        // Color swatch
        doc.setFillColor(r, g, b);
        doc.rect(17, tY + 3, 3, 3, 'F');

        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 30, 30);
        doc.text(label, 23, tY + 7);

        doc.setFont("helvetica", count === 0 ? "italic" : "bold");
        doc.setTextColor(count === 0 ? 160 : r, count === 0 ? 160 : g, count === 0 ? 160 : b);
        doc.text(String(count), 95, tY + 7);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);
        doc.text(`${pct}%`, 133, tY + 7);
        doc.text(status, 165, tY + 7);

        tY += 10;
    });

    // Totals row
    tY += 2;
    doc.setFillColor(236, 238, 240);
    doc.rect(15, tY, pageWidth - 30, 9, 'F');
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("TOTAL", 20, tY + 6);
    doc.text(String(records.length), 95, tY + 6);
    doc.text("100%", 133, tY + 6);
    tY += 15;

    // Observations card
    const cardY = tY;
    const cardH = pageHeight - cardY - 18;
    doc.setFillColor(242, 246, 245);
    doc.rect(15, cardY, pageWidth - 30, cardH, 'F');
    doc.setDrawColor(0, 109, 91);
    doc.setLineWidth(0.5);
    doc.rect(15, cardY, pageWidth - 30, cardH, 'D');

    doc.setTextColor(0, 109, 91);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("HR PIPELINE DENSITY OBSERVATIONS & ANALYSIS", 20, cardY + 8);

    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const obsLines = [
        "1. FIT SEGMENTATION: Candidates scored using a weighted framework - Skills (40%), Experience",
        "   Cohort (30%), Qualifications & Certifications (20%), Achievements (10%).",
        "",
        "2. COHORT DISTRIBUTION: Each experience band indicates pipeline depth. Senior bands signal",
        "   leadership capacity; Entry/Junior bands reflect operational support availability.",
        "",
        "3. HIRING ACTION: Contact top-ranked candidates per position immediately. Scores >= 85%",
        "   indicate high-priority call-ready profiles with zero-bias selection criteria."
    ];
    let obsY = cardY + 16;
    obsLines.forEach(ln => { doc.text(ln, 20, obsY); obsY += 5.5; });

    // Page 2 footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(7);
    doc.text("Reader OCR - Automated CV Intelligence Report", 15, pageHeight - 10);
    doc.text("Page 2 of 2", pageWidth - 25, pageHeight - 10);

    const reportFilename = `ReaderOCR_CSuite_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(reportFilename);
}

// ----------------------------------------------------
// HYPERLINK ACTIVE EXCEL EXPORTER
// ----------------------------------------------------

function exportToExcel() {
    if (appState.parsedRecords.length === 0) return;

    const dataRows = [];
    appState.parsedRecords.forEach(record => {
        const row = [
            record.data.candidateName || 'missing value',
            record.data.mobileNo || 'missing value',
            record.data.emailId || 'missing value',
            record.data.experience || 'missing value',
            record.data.qualification || 'missing value',
            record.data.specialisation || 'missing value',
            record.data.certification || 'missing value',
            record.data.currentCompany || 'missing value',
            record.data.currentDesignation || 'missing value',
            record.data.achievement || 'missing value',
            record.data.languagesKnown || 'missing value',
            record.data.skills || 'missing value',
            record.data.dateOfBirth || 'missing value',
            record.data.linkedinProfileUrl || 'missing value',
            record.data.address || 'missing value',
            record.data.location || 'missing value',
            record.data.maritalStatus || 'missing value',
            record.positionTitle || 'missing value'
        ];
        dataRows.push(row);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS, ...dataRows]);

    // Clickable hyperlink properties
    dataRows.forEach((row, rowIndex) => {
        const cellRef = XLSX.utils.encode_cell({ r: rowIndex + 1, c: 13 });
        const cellVal = row[13];

        if (cellVal && cellVal !== 'missing value') {
            const absoluteUrl = cellVal.startsWith('http') ? cellVal : 'https://' + cellVal;
            ws[cellRef] = {
                v: cellVal,
                t: 's',
                l: {
                    Target: absoluteUrl,
                    Tooltip: "Open LinkedIn Profile URL"
                }
            };
        }
    });

    XLSX.utils.book_append_sheet(wb, ws, "Candidate Data");
    
    const filename = `ReaderOCR_Excel_Export_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, filename);
}

// ----------------------------------------------------
// HEADLESS PRIVACY & CANDIDATE EMAIL GENERATION CENTER
// ----------------------------------------------------

function togglePrivacyModal() {
    const card = document.getElementById('privacy-disclaimer-card');
    if (card) {
        card.classList.toggle('hidden');
    }
}

// Close privacy disclaimer card if clicking outside
document.addEventListener('click', (e) => {
    const card = document.getElementById('privacy-disclaimer-card');
    const btn = document.querySelector('[onclick="togglePrivacyModal()"]');
    if (card && btn && !card.contains(e.target) && !btn.contains(e.target)) {
        card.classList.add('hidden');
    }
});

function populateEmailCandidateDropdown() {
    const select = document.getElementById('email-candidate-select');
    if (!select) return;
    
    select.innerHTML = '';
    
    if (appState.parsedRecords.length === 0) {
        const placeholder = document.createElement('option');
        placeholder.value = "placeholder";
        placeholder.textContent = "No candidates available";
        placeholder.selected = true;
        select.appendChild(placeholder);
        
        document.getElementById('email-suitability-container').classList.add('hidden');
        document.getElementById('email-preview-subject').value = '';
        document.getElementById('email-preview-body').value = '';
        return;
    }
    
    // Add default select option
    const defOpt = document.createElement('option');
    defOpt.value = "";
    defOpt.textContent = "-- Select a Candidate --";
    defOpt.selected = true;
    select.appendChild(defOpt);
    
    appState.parsedRecords.forEach(record => {
        const opt = document.createElement('option');
        opt.value = record.fileId;
        opt.textContent = record.data.candidateName || record.fileName;
        select.appendChild(opt);
    });
    
    document.getElementById('email-suitability-container').classList.add('hidden');
}

function handleEmailCandidateChange() {
    const select = document.getElementById('email-candidate-select');
    const container = document.getElementById('email-suitability-container');
    if (!select || !container) return;
    
    const candidateId = select.value;
    if (candidateId === "" || candidateId === "placeholder") {
        container.classList.add('hidden');
        return;
    }
    
    const record = appState.parsedRecords.find(r => r.fileId === candidateId);
    if (!record) {
        container.classList.add('hidden');
        return;
    }
    
    container.classList.remove('hidden');
    
    const badge = document.getElementById('email-suitability-badge');
    const roleText = document.getElementById('email-suitability-role');
    const explanationText = document.getElementById('email-suitability-explanation');
    
    const score = record.matchScore || 70;
    const isSuitable = score >= 80;
    
    badge.textContent = isSuitable ? `Suitable (${score}%)` : `Not Selected (${score}%)`;
    if (isSuitable) {
        badge.className = "text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border bg-green-50 text-green-700 border-green-200";
    } else {
        badge.className = "text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200";
    }
    
    roleText.textContent = record.positionTitle || record.bestFitRole || "General Pipeline";
    explanationText.textContent = record.roleExplanation || "No fit explanation extracted.";
}

async function generateCandidateEmail(useAI = false) {
    const select = document.getElementById('email-candidate-select');
    if (!select || select.value === "" || select.value === "placeholder") {
        alert("Please select a candidate first.");
        return;
    }
    
    const candidateId = select.value;
    const record = appState.parsedRecords.find(r => r.fileId === candidateId);
    if (!record) return;
    
    const subjectInput = document.getElementById('email-preview-subject');
    const bodyTextarea = document.getElementById('email-preview-body');
    
    subjectInput.value = "Drafting...";
    bodyTextarea.value = "Please wait, drafting communication...";
    
    if (useAI) {
        const isSuitable = (record.matchScore >= 80);
        let prompt = "";
        
        if (isSuitable) {
            prompt = `Draft a short, direct, and professional email to a candidate who has been shortlisted.
Use the following details:
- Name: ${record.data.candidateName}
- Target Job: ${record.positionTitle || record.bestFitRole}

Follow these rules:
1. Subject line must be EXACTLY: Shortlisted: [Target Job] Application - Sorigin Group (fill in [Target Job] with ${record.positionTitle || record.bestFitRole}).
2. The email body must be structured exactly like this:
Dear ${record.data.candidateName},

Congratulations! Your profile has been shortlisted for the ${record.positionTitle || record.bestFitRole} position at Sorigin Group.

As the next step, our Talent Acquisition team will be reaching out to schedule a brief introductory phone discussion. Please reply to this email with your current contact number and a few convenient slots for a call this week.

We look forward to connecting with you.

Best regards,

Talent Acquisition Team
Sorigin Group
3. Do not include any explanations, surrounding text, markdown blocks, or other formatting. Only return the Subject and Body separated by "===BODY===" in this format:
Subject: [The Subject Line]
===BODY===
[The email body text]`;
        } else {
            prompt = `Draft a short, polite, and professional rejection email.
Use the following details:
- Name: ${record.data.candidateName}
- Target Job: ${record.positionTitle || record.bestFitRole}

Follow these rules:
1. Subject line must be EXACTLY: Application Update: [Target Job] - Sorigin Group (fill in [Target Job] with ${record.positionTitle || record.bestFitRole}).
2. The email body must be structured exactly like this:
Dear ${record.data.candidateName},

Thank you for your interest in Sorigin Group and for taking the time to apply for the ${record.positionTitle || record.bestFitRole} position.

We have reviewed your application and, at this time, we have decided to move forward with other candidates whose experience more closely matches our immediate requirements. We will keep your credentials in our talent database for future openings that align with your background.

We appreciate your time and wish you the absolute best in your professional endeavors.

Sincerely,

Talent Acquisition Team
Sorigin Group
3. Do not include any explanations, surrounding text, markdown blocks, or other formatting. Only return the Subject and Body separated by "===BODY===" in this format:
Subject: [The Subject Line]
===BODY===
[The email body text]`;
        }

        try {
            let resultText = "";
            if (appState.provider && appState.provider !== 'default' && appState.apiKey) {
                try {
                    console.log(`[Email AI] Querying custom provider (${appState.provider})...`);
                    resultText = (await callCustomProviderAI(prompt, false)) || "";
                } catch (customErr) {
                    console.warn(`[Email AI] Custom provider (${appState.provider}) failed, falling back...`, customErr);
                }
            }
            if (!resultText) {
                try {
                    console.log("[Email AI] Querying Puter direct API...");
                    const response = await fetch("https://api.puter.com/puterai/openai/v1/chat/completions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: [{ role: "user", content: prompt }]
                        })
                    });
                    
                    if (response.ok) {
                        const resJson = await response.json();
                        if (resJson?.choices?.[0]?.message?.content) {
                            resultText = resJson.choices[0].message.content;
                        }
                    }
                } catch (puterErr) {
                    console.warn("[Email AI] Puter Direct failed, trying fallback...", puterErr);
                }
            }
            
            if (!resultText) {
                console.log("[Email AI] Querying Cerebras fallback...");
                const response = await fetch('/api/generate-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt: prompt
                    })
                });
                
                if (response.ok) {
                    const resJson = await response.json();
                    resultText = resJson.choices?.[0]?.message?.content || resJson.emailContent || "";
                }
            }
            
            if (resultText) {
                let subject = "Outreach regarding " + (record.positionTitle || record.bestFitRole);
                let body = resultText;
                
                if (resultText.includes("===BODY===")) {
                    const parts = resultText.split("===BODY===");
                    subject = parts[0].replace(/Subject:\s*/i, "").trim();
                    body = parts[1].trim();
                } else if (resultText.includes("Subject:")) {
                    const lines = resultText.split("\n");
                    const subjectLine = lines.find(l => l.startsWith("Subject:"));
                    if (subjectLine) {
                        subject = subjectLine.replace(/Subject:\s*/i, "").trim();
                        body = lines.filter(l => !l.startsWith("Subject:")).join("\n").trim();
                    }
                }
                
                subjectInput.value = subject;
                bodyTextarea.value = body;
            } else {
                throw new Error("No response received from AI engines.");
            }
        } catch (err) {
            console.error(err);
            generateClientDraft(record, subjectInput, bodyTextarea);
        }
    } else {
        generateClientDraft(record, subjectInput, bodyTextarea);
    }
}

function generateClientDraft(record, subjectInput, bodyTextarea) {
    const isSuitable = (record.matchScore >= 80);
    const candidateName = record.data.candidateName || "Candidate";
    const targetJob = record.positionTitle || record.bestFitRole || "Target Role";
    
    if (isSuitable) {
        subjectInput.value = `Shortlisted: ${targetJob} Application - Sorigin Group`;
        bodyTextarea.value = `Dear ${candidateName},

Congratulations! Your profile has been shortlisted for the ${targetJob} position at Sorigin Group.

As the next step, our Talent Acquisition team will be reaching out to schedule a brief introductory phone discussion. Please reply to this email with your current contact number and a few convenient slots for a call this week.

We look forward to connecting with you.

Best regards,

Talent Acquisition Team
Sorigin Group`;
    } else {
        subjectInput.value = `Application Update: ${targetJob} - Sorigin Group`;
        bodyTextarea.value = `Dear ${candidateName},

Thank you for your interest in Sorigin Group and for taking the time to apply for the ${targetJob} position.

We have reviewed your application and, at this time, we have decided to move forward with other candidates whose experience more closely matches our immediate requirements. We will keep your credentials in our talent database for future openings that align with your background.

We appreciate your time and wish you the absolute best in your professional endeavors.

Sincerely,

Talent Acquisition Team
Sorigin Group`;
    }
}

function copyGeneratedEmail() {
    const subject = document.getElementById('email-preview-subject').value;
    const body = document.getElementById('email-preview-body').value;
    
    if (!body || body.startsWith("Select a candidate")) {
        alert("No email has been generated yet.");
        return;
    }
    
    const textToCopy = `Subject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
        alert("Email copied to clipboard!");
    }).catch(err => {
        console.error("Could not copy text: ", err);
    });
}
