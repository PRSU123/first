import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/common/Toast';
import grievanceService from '../services/grievanceService';
import { IoCloudUploadOutline, IoCloseCircleOutline, IoArrowBackOutline } from 'react-icons/io5';

const CATEGORIES = [
  { value: 'INFRASTRUCTURE', label: '🏗️ Infrastructure' },
  { value: 'WATER', label: '💧 Water Problem' },
  { value: 'ELECTRICITY', label: '⚡ Electricity Issue' },
  { value: 'AGRICULTURE', label: '🌾 Agriculture Related' },
  { value: 'OTHERS', label: '📋 Anya / Other' },
];

const NewGrievancePage = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const handlePhotoSelect = (file) => {
    if (file && file.type.startsWith('image/')) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    } else {
      toast.warning('Please select an image file!');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files[0]) {
      handlePhotoSelect(e.dataTransfer.files[0]);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) {
      toast.warning('Please select a category!');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      if (photo) formData.append('photo', photo);

      await grievanceService.create(formData);
      toast.success('Grievance reported successfully! 🎉');
      navigate('/grievances');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report grievance!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-[700px] mx-auto animate-fade-in-up">
      {/* Back Button */}
      <button
        onClick={() => navigate('/grievances')}
        className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary mb-6 transition-colors cursor-pointer bg-transparent border-none"
      >
        <IoArrowBackOutline /> Go Back
      </button>

      <div className="glass-card">
        <h1 className="text-xl md:text-2xl font-extrabold gradient-text mb-2">
          Report Grievance 📝
        </h1>
        <p className="text-sm text-text-secondary mb-6">
          Describe your issue and we will take action quickly!
        </p>

        <form onSubmit={handleSubmit}>
          {/* Category */}
          <div className="mb-5">
            <label className="text-xs font-medium text-text-secondary mb-2 block tracking-wide">
              Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`p-3 rounded-xl text-xs font-medium transition-all cursor-pointer border text-center
                    ${category === cat.value
                      ? 'border-vc-green bg-vc-green/10 text-vc-green shadow-[0_0_0_2px_rgba(16,185,129,0.3)]'
                      : 'border-border-glass bg-bg-secondary text-text-secondary hover:border-vc-green hover:text-text-primary'
                    }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="mb-4">
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pothole on main road"
              className="input-vc"
              required
            />
          </div>

          {/* Description */}
          <div className="mb-5">
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">
              Details *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              rows={4}
              className="input-vc resize-y"
              required
            />
          </div>

          {/* Photo Upload (Drag & Drop) */}
          <div className="mb-6">
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">
              Attach Photo (Optional)
            </label>

            {photoPreview ? (
              <div className="relative inline-block">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-40 h-40 rounded-xl object-cover border border-border-glass"
                />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute -top-2 -right-2 text-vc-coral bg-bg-secondary rounded-full text-xl cursor-pointer border-none"
                >
                  <IoCloseCircleOutline />
                </button>
              </div>
            ) : (
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
                  ${dragActive
                    ? 'border-vc-green bg-vc-green/5'
                    : 'border-border-glass hover:border-vc-green'
                  }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
              >
                <IoCloudUploadOutline className="text-3xl text-text-muted mx-auto mb-2" />
                <p className="text-sm text-text-secondary">
                  Drag photo here or <span className="text-vc-green font-semibold">click to select</span>
                </p>
                <p className="text-xs text-text-muted mt-1">JPG, PNG (Max 5MB)</p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files[0] && handlePhotoSelect(e.target.files[0])}
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn-vc btn-vc-primary w-full py-3.5 text-base"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Submitting...
              </span>
            ) : (
              'Report Grievance 📩'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NewGrievancePage;
