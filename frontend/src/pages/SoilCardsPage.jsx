import { useEffect, useState, useRef } from 'react';
import { useToast } from '../components/common/Toast';
import agritechService from '../services/agritechService';
import { IoCloudUploadOutline, IoDocumentOutline } from 'react-icons/io5';

const SoilCardsPage = () => {
  const toast = useToast();
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    const fetchCards = async () => {
      setLoading(true);
      try {
        const res = await agritechService.getMySoilCards();
        setCards(res.data || []);
      } catch (err) {
        console.error('Soil cards error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCards();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('document', file);
      const res = await agritechService.uploadSoilCard(formData);
      setCards((prev) => [res.data, ...prev]);
      toast.success('Soil Health Card upload ho gaya! 🌱');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed!');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Soil Health Cards 🌱
          </h1>
          <p className="text-sm text-text-secondary mt-1">Apni mitti ki sehat jaanein</p>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="btn-vc btn-vc-primary"
        >
          <IoCloudUploadOutline className="text-lg" />
          {uploading ? 'Uploading...' : 'Upload New Card'}
        </button>
        <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleUpload} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card h-32 animate-pulse" />)}
        </div>
      ) : cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">🌱</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Soil Cards Found</h3>
          <p className="text-sm text-text-muted mt-1">Upload a PDF using the "Upload New Card" button.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card, idx) => (
            <div key={card.id || idx} className="glass-card glass-card-hover">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl stat-icon-green">
                  <IoDocumentOutline />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Soil Health Card #{card.id || idx + 1}</h3>
                  {card.issuedDate && (
                    <p className="text-xs text-text-muted">{new Date(card.issuedDate).toLocaleDateString('hi-IN')}</p>
                  )}
                </div>
              </div>

              {card.pdfUrl && (
                <a
                  href={card.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-vc btn-vc-blue w-full py-2 text-xs mt-3"
                >
                  📄 Document Dekhein
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SoilCardsPage;
