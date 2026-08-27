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
      if (parsed.params && (typeof parsed.params.E_mean === 'number' || typeof parsed.params.socialStrength === 'number')) {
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
      } else if (typeof parsed.E_mean === 'number') {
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
        if (parsed.params && (typeof parsed.params.E_mean === 'number' || typeof parsed.params.socialStrength === 'number')) {
          const scenario: UserScenario = {
            id: `imported-${Date.now()}`,
            name: parsed.name || file.name.replace('.json', ''),
            description: parsed.description || 'Imported from file',
            createdAt: Date.now(),
            params: parsed.params,
          };
          onImportScenario(scenario);
          setImportSuccess(`Imported "${scenario.name}"!`);
        } else {
          setImportError('File does not contain valid scenario format.');
        }
      } catch (err: any) {
        setImportError(`File error: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col text-slate-800">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-sm">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Scenario Management</h2>
              <p className="text-xs text-slate-500">Save, load, and share simulation conditions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50/50 gap-2 pt-2">
          <button
            onClick={() => setActiveTab('saved')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'saved'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Saved ({scenarios.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('save_new')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'save_new'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Current</span>
          </button>

          <button
            onClick={() => setActiveTab('import_export')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'import_export'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Import / Export</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar text-xs">
          
          {/* TAB 1: SAVED SCENARIOS */}
          {activeTab === 'saved' && (
            <div className="space-y-3">
              {scenarios.length === 0 ? (
                <div className="text-center py-8 text-slate-400 space-y-2">
                  <FileJson className="w-8 h-8 mx-auto opacity-50 text-slate-400" />
                  <p>No saved scenarios found.</p>
                  <button
                    onClick={() => setActiveTab('save_new')}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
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
                            ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">{sc.name}</span>
                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-100 text-indigo-800 border border-indigo-200">
                                  Active
                                </span>
                              )}
                            </div>
                            {sc.description && (
                              <p className="text-slate-600 text-xs leading-relaxed">{sc.description}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                onLoadScenario(sc);
                                onClose();
                              }}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-sm"
                            >
                              Load
                            </button>

                            <button
                              onClick={() => exportScenarioToJson(sc)}
                              className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors"
                              title="Download JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleCopyJson(sc)}
                              className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors"
                              title="Copy JSON"
                            >
                              {copiedId === sc.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => onDeleteScenario(sc.id)}
                              className="p-1.5 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200 transition-colors"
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

          {/* TAB 2: SAVE CURRENT CONFIG */}
          {activeTab === 'save_new' && (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Save className="w-4 h-4 text-indigo-600" />
                  <span>Save Active Parameters</span>
                </h3>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Scenario Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Asymmetric Bias with Slow Update"
                    value={newScenarioName}
                    onChange={e => setNewScenarioName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 shadow-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Description (Optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Describe the test conditions..."
                    value={newScenarioDesc}
                    onChange={e => setNewScenarioDesc(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 custom-scrollbar resize-none shadow-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newScenarioName.trim()}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-sm transition-colors"
                >
                  Save Scenario
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: IMPORT / EXPORT */}
          {activeTab === 'import_export' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Import Scenario File (.json)</span>
                </h3>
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
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 rounded-lg font-semibold cursor-pointer transition-colors border border-slate-200 flex items-center gap-1.5 shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose JSON File</span>
                  </label>
                  
                  <button
                    onClick={() => exportAllScenariosToJson(scenarios)}
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-lg font-semibold transition-colors border border-slate-200 flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export All Bundle</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <FileJson className="w-4 h-4 text-indigo-600" />
                  <span>Paste Scenario JSON Text</span>
                </h3>
                <textarea
                  rows={4}
                  placeholder='Paste {"name": "...", "params": {...}} JSON here...'
                  value={jsonInput}
                  onChange={e => setJsonInput(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-mono text-xs text-slate-900 focus:outline-none focus:border-indigo-600 custom-scrollbar resize-none shadow-sm"
                />
                
                {importError && (
                  <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {importError}
                  </div>
                )}
                {importSuccess && (
                  <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
                    {importSuccess}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={handleImportText}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm transition-colors"
                  >
                    Import Text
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
