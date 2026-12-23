import FeedbackForm from '@/components/FeedbackForm';

export default function FeedbackPage() {
  return (
    <div className="fbp-page" style={{
      minHeight: '100vh',
      background: '#060D19',
      color: '#F4F8FC',
      fontFamily: "'Nunito', sans-serif",
      padding: '48px 24px',
    }}>
      {/* Page fonts (React hoists this into <head>) */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap"
        precedence="default"
      />
      <style>{`@media (max-width: 1023px) { html[data-sidebar="on"] .fbp-page { padding-top: 104px !important; } }`}</style>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            display: 'inline-block',
            background: '#0F2D2A',
            color: '#00D6A0',
            border: '1px solid #1F7F68',
            borderRadius: 999,
            padding: '4px 16px',
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: '0.07em',
            textTransform: 'uppercase' as const,
            marginBottom: 16,
          }}>
            Beta · Help us improve
          </div>
          <h1 style={{
            fontSize: 'clamp(24px, 4vw, 36px)',
            fontWeight: 900,
            color: '#F4F8FC',
            margin: '0 0 12px',
            lineHeight: 1.2,
          }}>
            Help us improve UniQuest AI 🎓
          </h1>
          <p style={{
            color: '#A9B8CC',
            fontSize: 15,
            maxWidth: 460,
            margin: '0 auto',
            lineHeight: 1.6,
            fontWeight: 600,
          }}>
            We&apos;re currently inviting students to test our platform. Tell us what works, what is confusing, and what is missing, so we can fix the most important problems first.
          </p>
        </div>

        {/* Form card */}
        <div style={{
          background: '#0E1A2B',
          border: '1px solid #1D3350',
          borderRadius: 16,
          padding: '40px',
        }}>
          <FeedbackForm lightMode />
        </div>

        <p style={{
          textAlign: 'center',
          fontSize: 12,
          color: '#7488A3',
          fontWeight: 600,
          marginTop: 20,
        }}>
          🔒 Feedback is shown publicly only with your permission and after review · UniQuest AI by Ariesian Tech 🇵🇰
        </p>
      </div>
    </div>
  );
}
