import React, { useEffect, useState } from 'react';

const Toast = ({ message, type = 'success', onClose, duration = 3000 }) => {
    const [progress, setProgress] = useState(100);

    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);

        const progressInterval = setInterval(() => {
            setProgress((prev) => Math.max(0, prev - (100 / (duration / 10))));
        }, 10);

        return () => {
            clearTimeout(timer);
            clearInterval(progressInterval);
        };
    }, [duration, onClose]);

    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    const colors = {
        success: 'border-green-500 bg-white text-green-700 shadow-green-100',
        error: 'border-rose-500 bg-white text-rose-700 shadow-rose-100',
        warning: 'border-amber-500 bg-white text-amber-700 shadow-amber-100',
        info: 'border-blue-500 bg-white text-blue-700 shadow-blue-100'
    };

    return (
        <div className={`fixed top-0 right-0 z-[200] flex items-center gap-4 px-6 py-4 rounded-xl border-2 shadow-2xl animate-in fade-in slide-in-from-top-8 duration-500 ${colors[type]}`}>
            <span className="text-xl">{icons[type]}</span>
            <p className="font-bold tracking-tight">{message}</p>
            <div className="absolute bottom-0 left-0 h-1 bg-current opacity-20" style={{ width: `${progress}%`, transition: 'width 10ms linear' }}></div>
        </div>
    );
};

export default Toast;
