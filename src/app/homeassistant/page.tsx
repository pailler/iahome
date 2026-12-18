'use client';

export default function HomeAssistantAppPage() {
  return (
    <iframe
      title="Home Assistant IAHome"
      src="/homeassistant/embed"
      className="fixed inset-0 w-full h-full border-0 bg-white"
      allow="clipboard-write; fullscreen; notifications"
    />
  );
}
