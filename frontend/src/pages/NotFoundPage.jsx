import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center animate-fade-in-up">
        {/* Animated 404 */}
        <div className="text-8xl md:text-9xl font-black mb-4 gradient-text-blue animate-pulse-scale">
          404
        </div>

        {/* Floating Village Icon */}
        <div className="text-6xl mb-6 animate-float">🏘️</div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-text-primary mb-3">
          Page Not Found! 🛤️
        </h1>

        <p className="text-base text-text-secondary mb-8 max-w-md mx-auto">
          You seem to be lost. This part of the village hasn't been built yet.
          Go back to the Dashboard?
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/dashboard" className="btn-vc btn-vc-primary px-8 py-3">
            🏠 Dashboard Par Jayein
          </Link>
          <Link to="/login" className="btn-vc btn-vc-ghost px-8 py-3">
            🔐 Login Page
          </Link>
        </div>

        {/* Fun fact */}
        <div className="mt-12 text-sm text-text-muted italic">
          "It's okay to get lost, as long as you find your way back" 🙏
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
