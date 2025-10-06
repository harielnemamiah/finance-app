import React, { useState } from 'react';
import axios from 'axios';
import { Upload, Download, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';

const api = axios.create({
  baseURL: 'http://localhost:8000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const DataManagement = ({ onDataChanged }) => {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/import/json', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setResult({
        type: 'success',
        message: response.data.message,
        details: `${response.data.imported} importadas, ${response.data.skipped} ignoradas`
      });

      // Recarregar dados
      if (onDataChanged) {
        setTimeout(() => onDataChanged(), 1000);
      }

    } catch (error) {
      setResult({
        type: 'error',
        message: 'Erro ao importar',
        details: error.response?.data?.detail || error.message
      });
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/export/json', {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `financas_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      setResult({
        type: 'success',
        message: 'Backup criado com sucesso!',
        details: 'Arquivo baixado'
      });

    } catch (error) {
      setResult({
        type: 'error',
        message: 'Erro ao exportar',
        details: error.response?.data?.detail || error.message
      });
    }
  };

  const handleDeleteAll = async () => {
  try {
    const response = await api.delete('/transactions/reset?confirm=true');  // ← Mudou aqui
    
    setResult({
      type: 'success',
      message: 'Transações deletadas',
      details: `${response.data.deleted} transações removidas`
    });

    setShowDeleteConfirm(false);

    if (onDataChanged) {
      setTimeout(() => onDataChanged(), 1000);
    }

  } catch (error) {
    const errorMsg = error.response?.data?.detail 
      ? (typeof error.response.data.detail === 'string' 
         ? error.response.data.detail 
         : 'Erro ao processar resposta')
      : error.message;

    setResult({
      type: 'error',
      message: 'Erro ao deletar',
      details: errorMsg
    });
    
    setShowDeleteConfirm(false);
  }
};

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">Gerenciamento de Dados</h3>

      <div className="space-y-4">
        {/* Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition">
          <Upload className="mx-auto mb-2 text-gray-400" size={32} />
          <label className="cursor-pointer">
            <span className="text-blue-600 font-medium hover:text-blue-700">
              Clique para importar transações
            </span>
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>
          <p className="text-xs text-gray-500 mt-2">Arquivo JSON apenas</p>
          {uploading && (
            <div className="mt-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-gray-600 mt-2">Importando...</p>
            </div>
          )}
        </div>

        {/* Export */}
        <button
          onClick={handleExport}
          className="w-full bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
        >
          <Download size={20} />
          Baixar Backup (JSON)
        </button>

        {/* Delete All */}
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2"
        >
          <Trash2 size={20} />
          Deletar Todas Transações
        </button>

        {/* Result Message */}
        {result && (
          <div className={`border-l-4 rounded p-4 ${
            result.type === 'success' 
              ? 'bg-green-50 border-green-500' 
              : 'bg-red-50 border-red-500'
          }`}>
            <div className="flex items-start gap-3">
              {result.type === 'success' ? (
                <CheckCircle className="text-green-600 flex-shrink-0" size={20} />
              ) : (
                <AlertTriangle className="text-red-600 flex-shrink-0" size={20} />
              )}
              <div>
                <p className={`font-semibold ${
                  result.type === 'success' ? 'text-green-900' : 'text-red-900'
                }`}>
                  {result.message}
                </p>
                <p className={`text-sm ${
                  result.type === 'success' ? 'text-green-700' : 'text-red-700'
                }`}>
                  {result.details}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <div className="flex items-start gap-4 mb-4">
              <AlertTriangle className="text-red-600 flex-shrink-0" size={24} />
              <div>
                <h3 className="text-lg font-bold text-gray-900">Confirmar Exclusão</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Você tem certeza que deseja deletar TODAS as transações? 
                  Esta ação não pode ser desfeita!
                </p>
                <p className="text-sm text-red-600 mt-2 font-semibold">
                  Recomendamos fazer backup antes.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteAll}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Sim, deletar tudo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataManagement;