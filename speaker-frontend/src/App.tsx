import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'https://localhost:5001';

interface UploadResponse {
  taskId: string;
}

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [taskIdFromUpload, setTaskIdFromUpload] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [fileName, setFileName] = useState<string>(''); // Поле для названия
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Инициализация записи
  useEffect(() => {
    if (!isRecording) return;

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const audioFile = new File([audioBlob], `${fileName || 'recording'}.wav`, { type: 'audio/wav' });
          setFile(audioFile);
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
      })
      .catch(error => {
        console.error('Ошибка доступа к микрофону:', error);
        setStatusMessage('Ошибка: Разрешите доступ к микрофону.');
        setIsRecording(false);
      });
  }, [isRecording, fileName]);

  const handleStartRecording = () => {
    if (isRecording) return;
    setIsRecording(true);
    setStatusMessage('Запись началась...');
  };

  const handleStopRecording = () => {
    if (!isRecording || !mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
    setStatusMessage('Запись завершена. Введите название и отправьте.');
  };

  const handleUpload = async () => {
    if (!file || !fileName) {
      setStatusMessage('Запишите файл и введите название!');
      return;
    }

    const formData = new FormData();
    formData.append('audioFile', file);
    formData.append('fileName', fileName); // Отправляем название на сервер

    try {
      const response = await axios.post<UploadResponse>(`${API_BASE}/api/audio/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setTaskIdFromUpload(response.data.taskId);
      setStatusMessage(`Аудио "${fileName}" успешно загружено! Task ID: ${response.data.taskId}`);
      setFile(null); // Сбрасываем файл после загрузки
      setFileName(''); // Сбрасываем название
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      setStatusMessage('Ошибка при загрузке аудио.');
    }
  };

  return (
    <div className="app-container">
      <h1 className="title">Speaker Recognition</h1>

      {/* Секция записи и загрузки аудио */}
      <section className="card">
        <h2 className="card-title">Запись и Загрузка Аудио</h2>
        <div className="card-content">
          <button
            onClick={handleStartRecording}
            disabled={isRecording}
            className="main-button"
          >
            Начать Запись
          </button>
          <button
            onClick={handleStopRecording}
            disabled={!isRecording}
            className="main-button"
            style={{ marginTop: '10px' }} // Расстояние между кнопками
          >
            Остановить Запись
          </button>
          <input
            type="text"
            placeholder="Название файла"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="text-input"
            style={{ marginTop: '10px' }} // Расстояние между кнопкой и полем
          />
          <button onClick={handleUpload} className="main-button" disabled={!file || !fileName} style={{ marginTop: '10px' }}>
            Отправить
          </button>
          {statusMessage && <p className="status-message">{statusMessage}</p>}
          {taskIdFromUpload && <p className="task-id">Task ID: {taskIdFromUpload}</p>}
        </div>
      </section>
    </div>
  );
};

export default App;