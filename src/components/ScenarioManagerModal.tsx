import React, { useState, useRef } from 'react';
import { SimulationParameters, UserScenario } from '../types';
import { 
  FolderOpen, 
  Save, 
  Download, 
  Upload, 
  Copy, 
  Check, 
  Trash2, 
  Plus, 
  Share2, 
  X, 
  FileJson, 
  Sparkles,
  Layers,
  ArrowRight
} from 'lucide-react';
import { exportScenarioToJson, exportAllScenariosToJson } from '../simulation/scenarios';

interface ScenarioManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParams: SimulationParameters;
  scenarios: UserScenario[];
  activeScenarioId: string | null;
  onLoadScenario: (scenario: UserScenario) => void;
  onSaveScenario: (name: string, description: string, params: SimulationParameters) => void;
  onDeleteScenario: (id: string) => void;
  onImportScenario: (scenario: UserScenario) => void;
}

export const ScenarioManagerModal: React.FC<ScenarioManagerModalProps> = ({
  isOpen,
  onClose,
  currentParams,
  scenarios,
  activeScenarioId,
  onLoadScenario,
  onSaveScenario,
  onDeleteScenario,
  onImportScenario,
}) => {
  const [activeTab, setActiveTab] = useState<'saved' | 'save_new' | 'import_export'>('saved');
  const [newScenarioName, setNewScenarioName] = useState('');
  const [newScenarioDesc, setNewScenarioDesc] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScenarioName.trim()) return;
    onSaveScenario(newScenarioName.trim(), newScenarioDesc.trim(), currentParams);
    setNewScenarioName('');
    setNewScenarioDesc('');
    setActiveTab('saved');
  };

  const handleCopyJson = (scenario: UserScenario) => {
    const jsonStr = JSON.stringify(scenario, null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopiedId(scenario.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleImportText = () => {
    setImportError(null);
    setImportSuccess(null);
    if (!jsonInput.trim()) {
      setImportError('Please paste scenario JSON text first.');
      return;
    }
    try {
      const parsed = JSON.parse(jsonInput.trim());
      if (parsed.params && typeof parsed.params.socialStrength === 'number') {
        const scenario: UserScenario = {
          id: `imported-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          name: parsed.name || 'Imported Scenario',
          description: parsed.description || 'Imported from JSON',
          createdAt: Date.now(),
          params: parsed.params,
        };
        onImportScenario(scenario);
        setImportSuccess(`Successfully imported "${scenario.name}"!`);
        setJsonInput('');
        setTimeout(() => {
          setActiveTab('saved');
          setImportSuccess(null);
        }, 1200);
      } else if (typeof parsed.socialStrength === 'number') {
        // Raw parameters object
        const scenario: UserScenario = {
          id: `imported-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          name: 'Imported Parameters',
          description: 'Imported from raw parameters JSON',
          createdAt: Date.now(),
          params: parsed,
        };
        onImportScenario(scenario);
        setImportSuccess('Successfully imported scenario configuration!');
        setJsonInput('');
        setTimeout(() => {
          setActiveTab('saved');
          setImportSuccess(null);
        }, 1200);
      } else {
        setImportError('Invalid format: JSON does not contain valid simulation parameters.');
      }
    } catch (e: any) {
      setImportError(`JSON syntax error: ${e.message}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed.params && typeof parsed.params.socialStrength === 'number') {
          const scenario: UserScenario = {
            id: `imported-${Date.now()}`,
            name: parsed.name || file.name.replace('.json', ''),
            description: parsed.description || 'Imported from file',
            createdAt: Date.now(),
            params: parsed.params,
          };
          onImportScenario(scenario);
          setImportSuccess(`Imported "${scenario.name}"!`);
          setTimeout(() => {
            setActiveTab('saved');
            setImportSuccess(null);
          }, 1200);
        } else if (typeof parsed.socialStrength === 'number') {
          const scenario: UserScenario = {
            id: `imported-${Date.now()}`,
            name: file.name.replace('.json', ''),
            description: 'Imported from file',
            createdAt: Date.now(),
            params: parsed,
          };
          onImportScenario(scenario);
          setImportSuccess(`Imported "${scenario.name}"!`);
          setTimeout(() => {
            setActiveTab('saved');
            setImportSuccess(null);
          }, 1200);
        } else {
          setImportError('File does not match expected scenario format.');
        }
      } catch (err: any) {
        setImportError(`Could not parse JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#121216] border border-zinc-700/80 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col text-zinc-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 bg-[#141418]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Scenario Configurations</h2>
              <p className="text-xs text-zinc-400">Save, load, and share custom parameter setups</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-800 px-6 bg-[#101013] gap-2 pt-2">
          <button
            onClick={() => setActiveTab('saved')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'saved'
                ? 'border-indigo-500 text-indigo-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Saved Scenarios ({scenarios.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('save_new')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'save_new'
                ? 'border-indigo-500 text-indigo-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Current Configuration</span>
          </button>

          <button
            onClick={() => setActiveTab('import_export')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'import_export'
                ? 'border-indigo-500 text-indigo-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Import / Export</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar text-xs">
          
          {/* TAB 1: SAVED SCENARIOS LIST */}
          {activeTab === 'saved' && (
            <div className="space-y-3">
              {scenarios.length === 0 ? (
                <div className="text-center py-8 text-zinc-500 space-y-2">
                  <FileJson className="w-8 h-8 mx-auto opacity-50 text-zinc-400" />
                  <p>No saved scenarios found.</p>
                  <button
                    onClick={() => setActiveTab('save_new')}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium"
                  >
                    Save Current Configuration
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {scenarios.map(sc => {
                    const isActive = activeScenarioId === sc.id;
                    return (
                      <div
                        key={sc.id}
                        className={`p-3.5 rounded-xl border transition-all ${
                          isActive
                            ? 'bg-indigo-950/25 border-indigo-500/50 shadow-md'
                            : 'bg-[#15151a] border-zinc-800/90 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-zinc-100">{sc.name}</span>
                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                  Active
                                </span>
                              )}
                            </div>
                            {sc.description && (
                              <p className="text-zinc-400 text-xs leading-relaxed">{sc.description}</p>
                            )}
                            {/* Summary Badges of Key Parameters */}
                            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono text-zinc-400">
                              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                                Mixing: {sc.params.mixingStrength.toFixed(2)}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                                Homophily: {sc.params.beliefAttraction?.toFixed(2) ?? '0.00'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                                Social: {sc.params.socialStrength.toFixed(2)}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                                Pref Mean: {sc.params.motivationMean?.toFixed(2) ?? '0.50'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                                Truth: {sc.params.trueValue.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                onLoadScenario(sc);
                                onClose();
                              }}
                              className="px-3 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 rounded-lg font-semibold text-xs transition-colors shadow"
                              title="Load this scenario"
                            >
                              Load
                            </button>

                            <button
                              onClick={() => exportScenarioToJson(sc)}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg border border-zinc-800 transition-colors"
                              title="Export / Download JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleCopyJson(sc)}
                              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg border border-zinc-800 transition-colors"
                              title="Copy JSON to Clipboard"
                            >
                              {copiedId === sc.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => onDeleteScenario(sc.id)}
                              className="p-1.5 bg-zinc-900 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-300 rounded-lg border border-zinc-800 transition-colors"
                              title="Delete scenario"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SAVE CURRENT CONFIGURATION */}
          {activeTab === 'save_new' && (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="bg-[#15151a] p-4 rounded-xl border border-zinc-800 space-y-3">
                <h3 className="font-semibold text-sm text-zinc-100 flex items-center gap-1.5">
                  <Save className="w-4 h-4 text-indigo-400" />
                  <span>Save Active Simulation Parameters</span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Save all current sliders, continuous preference distributions, and movement settings under a custom name.
                </p>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-300">Scenario Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. My Custom Homophily & High Noise Test"
                    value={newScenarioName}
                    onChange={e => setNewScenarioName(e.target.value)}
                    className="w-full bg-[#0c0c0f] border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-300">Description (Optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Describe the hypothesis or parameter conditions..."
                    value={newScenarioDesc}
                    onChange={e => setNewScenarioDesc(e.target.value)}
                    className="w-full bg-[#0c0c0f] border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 custom-scrollbar resize-none"
                  />
                </div>
              </div>

              {/* Current Parameters Snapshot Summary */}
              <div className="bg-[#15151a] p-3 rounded-xl border border-zinc-800 space-y-1.5 text-xs">
                <div className="font-semibold text-zinc-300">Parameters Snapshot:</div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-zinc-400">
                  <div>Mixing: <strong className="text-zinc-200">{currentParams.mixingStrength.toFixed(2)}</strong></div>
                  <div>Homophily: <strong className="text-zinc-200">{currentParams.beliefAttraction.toFixed(2)}</strong></div>
                  <div>Attraction: <strong className="text-zinc-200">{currentParams.socialAttraction.toFixed(2)}</strong></div>
                  <div>Pref Mean: <strong className="text-zinc-200">{currentParams.motivationMean.toFixed(2)}</strong></div>
                  <div>Pref Var: <strong className="text-zinc-200">{currentParams.motivationVariance.toFixed(2)}</strong></div>
                  <div>Motiv Str: <strong className="text-zinc-200">{currentParams.motivationStrength.toFixed(2)}</strong></div>
                  <div>True Value: <strong className="text-emerald-400">{currentParams.trueValue.toFixed(2)}</strong></div>
                  <div>Evidence: <strong className="text-zinc-200">{currentParams.evidenceStrength.toFixed(2)}</strong></div>
                  <div>Agents: <strong className="text-zinc-200">{currentParams.agentCount}</strong></div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newScenarioName.trim()}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold shadow-md transition-colors"
                >
                  Save Scenario
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: IMPORT / EXPORT */}
          {activeTab === 'import_export' && (
            <div className="space-y-4">
              
              {/* File Upload Section */}
              <div className="bg-[#15151a] p-4 rounded-xl border border-zinc-800 space-y-3">
                <h3 className="font-semibold text-sm text-zinc-100 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-emerald-400" />
                  <span>Import Scenario File (.json)</span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Select or drop a scenario JSON file exported from another user or session.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="scenario-file-input"
                  />
                  <label
                    htmlFor="scenario-file-input"
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg font-semibold cursor-pointer transition-colors border border-zinc-700 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose JSON File</span>
                  </label>
                  
                  <button
                    onClick={() => exportAllScenariosToJson(scenarios)}
                    className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg font-medium transition-colors border border-zinc-800 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export All Scenarios Bundle</span>
                  </button>
                </div>
              </div>

              {/* Paste JSON Section */}
              <div className="bg-[#15151a] p-4 rounded-xl border border-zinc-800 space-y-3">
                <h3 className="font-semibold text-sm text-zinc-100 flex items-center gap-1.5">
                  <FileJson className="w-4 h-4 text-sky-400" />
                  <span>Paste Scenario JSON Text</span>
                </h3>
                <textarea
                  rows={4}
                  placeholder='Paste {"name": "...", "params": {...}} JSON here...'
                  value={jsonInput}
                  onChange={e => setJsonInput(e.target.value)}
                  className="w-full bg-[#0c0c0f] border border-zinc-700 rounded-lg px-3 py-2 font-mono text-xs text-zinc-200 focus:outline-none focus:border-sky-500 custom-scrollbar resize-none"
                />
                
                {importError && (
                  <div className="p-2 rounded bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs">
                    {importError}
                  </div>
                )}
                {importSuccess && (
                  <div className="p-2 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs">
                    {importSuccess}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={handleImportText}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-semibold shadow-md transition-colors"
                  >
                    Import from Text
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
