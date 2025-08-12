import React, { useState } from "react";

export const countries = [
  "United States", "Canada", "United Kingdom", "Australia", "India", "Germany", "France", "Japan", "China", "Brazil", "The Netherlands", "Other"
];

export interface LocationFormProps {
  initialCountry: string;
  initialCity: string;
  onUpdated: () => void;
}

export function LocationForm({ initialCountry, initialCity, onUpdated }: LocationFormProps) {
  const [country, setCountry] = useState(initialCountry);
  const [city, setCity] = useState(initialCity);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country, city })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
        onUpdated();
      } else {
        setError(data.error || "Failed to update location");
      }
    } catch {
      setError("Failed to update location");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="mb-4 flex flex-col sm:flex-row gap-2 sm:items-center" onSubmit={handleSubmit}>
      <select
        className="border rounded px-2 py-1 text-sm"
        value={country}
        onChange={e => setCountry(e.target.value)}
        required
      >
        <option value="">Select Country</option>
        {countries.map(c => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <input
        className="border rounded px-2 py-1 text-sm"
        type="text"
        placeholder="City"
        value={city}
        onChange={e => setCity(e.target.value)}
        required
      />
      <button
        type="submit"
        className="bg-blue-600 text-white px-3 py-1 rounded text-sm disabled:opacity-60"
        disabled={loading}
      >
        {loading ? "Saving..." : "Save"}
      </button>
      {success && <span className="text-green-600 text-xs ml-2">Saved!</span>}
      {error && <span className="text-red-600 text-xs ml-2">{error}</span>}
    </form>
  );
}
