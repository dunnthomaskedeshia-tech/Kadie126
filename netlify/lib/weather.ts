/**
 * Live weather for the styler. Open-Meteo needs no key; the request's own
 * geolocation is used when Netlify provides it, otherwise the profile's home
 * city. If the call fails the styler still gets a usable hot-and-humid day.
 */

export type Weather = {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  rainChance: number;
  rainNote: string | null;
  place: string;
  live: boolean;
};

const FALLBACK: Weather = {
  tempC: 31,
  feelsLikeC: 37,
  humidity: 78,
  rainChance: 62,
  rainNote: "Showers 15:00",
  place: "Singapore",
  live: false,
};

export async function getWeather(
  lat: number | undefined,
  lon: number | undefined,
  place: string,
): Promise<Weather> {
  const latitude = lat ?? 1.3521;
  const longitude = lon ?? 103.8198;

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation` +
    `&hourly=precipitation_probability&forecast_days=1&timezone=auto`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return { ...FALLBACK, place };
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
      };
      hourly?: { time?: string[]; precipitation_probability?: number[] };
    };

    const cur = data.current ?? {};
    const times = data.hourly?.time ?? [];
    const probs = data.hourly?.precipitation_probability ?? [];

    let rainChance = 0;
    let rainNote: string | null = null;
    const nowHour = new Date().getHours();
    for (let i = 0; i < times.length; i++) {
      const hour = Number(times[i].slice(11, 13));
      const p = probs[i] ?? 0;
      if (p > rainChance) rainChance = p;
      if (!rainNote && hour >= nowHour && p >= 55) {
        rainNote = `${p >= 75 ? "Rain" : "Showers"} ${times[i].slice(11, 16)}`;
      }
    }

    return {
      tempC: Math.round(cur.temperature_2m ?? FALLBACK.tempC),
      feelsLikeC: Math.round(cur.apparent_temperature ?? cur.temperature_2m ?? FALLBACK.feelsLikeC),
      humidity: Math.round(cur.relative_humidity_2m ?? FALLBACK.humidity),
      rainChance: Math.round(rainChance),
      rainNote,
      place,
      live: true,
    };
  } catch {
    return { ...FALLBACK, place };
  }
}
