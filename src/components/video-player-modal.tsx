'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ServerOption {
  id: string;
  label: string;
}

interface VideoPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  streamUrl: string;
  title: string;
  activeStream: string;
  onStreamChange: (streamId: string) => void;
  servers: ServerOption[];
}

export function VideoPlayerModal({
  isOpen,
  onClose,
  streamUrl,
  title,
  activeStream,
  onStreamChange,
  servers,
}: VideoPlayerModalProps) {
  const [showControls, setShowControls] = useState(true);
  const [showServerMenu, setShowServerMenu] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setShowServerMenu(false); // reset state
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Hide controls after 3 seconds of inactivity
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (!showServerMenu) {
          setShowControls(false);
        }
      }, 3000);
    };

    if (isOpen) {
      window.addEventListener('mousemove', handleMouseMove);
      // initial timeout
      timeout = setTimeout(() => setShowControls(false), 3000);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, [isOpen, showServerMenu]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] bg-black flex flex-col"
        >
          {/* Overlay Controls */}
          <AnimatePresence>
            {showControls && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-start pointer-events-none bg-gradient-to-b from-black/80 to-transparent"
              >
                {/* Top Left: Back & Title */}
                <div className="flex items-center gap-4 pointer-events-auto">
                  <button
                    onClick={onClose}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-white transition-colors flex items-center justify-center group"
                  >
                    <ArrowLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
                  </button>
                  <h2 className="text-xl md:text-2xl font-bold text-white drop-shadow-md hidden sm:block">
                    {title}
                  </h2>
                </div>

                {/* Top Right: Server Selection */}
                <div className="relative pointer-events-auto">
                  <button
                    onClick={() => setShowServerMenu(!showServerMenu)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl text-white transition-colors"
                  >
                    <Settings className="w-5 h-5" />
                    <span className="hidden sm:inline font-medium">Server</span>
                  </button>

                  <AnimatePresence>
                    {showServerMenu && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                        className="absolute right-0 top-full mt-3 w-56 bg-[#0f1115]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-2 flex flex-col gap-1"
                      >
                        <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Select Server
                        </div>
                        {servers.map((server) => (
                          <button
                            key={server.id}
                            onClick={() => {
                              onStreamChange(server.id);
                              setShowServerMenu(false);
                            }}
                            className={cn(
                              "w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-between",
                              activeStream === server.id
                                ? "bg-[#00e1ff]/20 text-[#00e1ff]"
                                : "text-gray-300 hover:bg-white/10 hover:text-white"
                            )}
                          >
                            {server.label}
                            {activeStream === server.id && (
                              <span className="w-2 h-2 rounded-full bg-[#00e1ff] animate-pulse" />
                            )}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Video Iframe */}
          <div className="flex-1 w-full h-full bg-black flex items-center justify-center">
            {streamUrl ? (
              <iframe
                key={streamUrl}
                src={streamUrl}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <div className="text-gray-500 animate-pulse">Loading stream...</div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
