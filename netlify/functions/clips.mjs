const LOGINS = ["adinross", "illojuan", "caseoh_", "theburntpeanut", "auronplay", "kaicenat", "aminematue", "rubius", "ohnepixel", "squeezie", "xqc", "clix", "ibai", "ninja", "thegrefg", "jynxzi", "juansguarnizo", "shroud", "elmariana", "elspreen", "pokimane", "sodapoppin", "alanzoka", "timthetatman", "riotgames", "coringa", "sypherpk", "myth", "mongraal", "eslcs", "nickmercs", "ishowspeed", "quackity", "fortnite", "summit1g", "dream", "amouranth", "moistcr1tikal", "nickeh30", "montanablack88", "elded", "loltyler1", "stableronaldo", "buster", "tubbo", "quackitytoo", "valorant", "georgenotfound", "gotaga", "mrsavage", "slakuntv", "tenz", "dakotaz", "elxokas", "gaules", "philza", "ranboolive", "s1mple", "symfuhny", "joe_bartolozzi", "trymacs", "fanum", "bratishkinoff", "ludwig", "paulinholokobr", "castro_1021", "sykkuno", "cellbit", "lacy", "agent00", "duke", "deepins02", "rainbow6", "vegetta777", "tarik", "rayasianboy", "papaplatte", "alexby11", "aydan", "hasanabi", "jelty", "cloakzy", "loserfruit", "2xrakai", "marlon", "lirik", "lolitofdez", "axozer", "iitztimmy", "jasontheween", "flight23white", "aceu", "plaqueboymax", "anomaly", "disguisedtoast", "thedanirep", "anyme023", "warframe", "roier", "zubarefff", "adapt", "silky", "ddg", "n3on"];

export default async () => {
  try {
    const id = process.env.TWITCH_CLIENT_ID;
    const auth = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({ client_id: id || '', client_secret: process.env.TWITCH_CLIENT_SECRET || '', grant_type: 'client_credentials' })
    });
    if (!auth.ok) throw new Error('Twitch login failed: check your two Netlify keys');
    const { access_token } = await auth.json();
    const get = async path => {
      const r = await fetch('https://api.twitch.tv/helix/' + path, { headers: { 'Client-Id': id, Authorization: 'Bearer ' + access_token } });
      if (!r.ok) throw new Error('Twitch error ' + r.status);
      return (await r.json()).data;
    };
    const users = [];
    for (let i = 0; i < LOGINS.length; i += 100) users.push(...await get('users?' + LOGINS.slice(i, i + 100).map(l => 'login=' + l).join('&')));
    const now = Date.now();
    const range = `started_at=${new Date(now - 864e5).toISOString()}&ended_at=${new Date(now).toISOString()}`;
    let clips = [];
    for (let i = 0; i < users.length; i += 20) {
      const done = await Promise.allSettled(users.slice(i, i + 20).map(async u =>
        (await get(`clips?broadcaster_id=${u.id}&first=3&${range}`)).map(c => ({
          who: u.display_name, title: c.title, url: c.url, img: c.thumbnail_url, views: c.view_count, game: c.game_id,
          hours: Math.max(1, (now - Date.parse(c.created_at)) / 36e5)
        }))));
      done.forEach(d => d.status === 'fulfilled' && clips.push(...d.value));
    }
    clips = clips.sort((a, b) => b.views / b.hours - a.views / a.hours).slice(0, 150);
    const ids = [...new Set(clips.map(c => c.game).filter(Boolean))].slice(0, 100);
    const games = ids.length ? await get('games?' + ids.map(g => 'id=' + g).join('&')) : [];
    clips.forEach(c => c.game = games.find(g => g.id === c.game)?.name || 'Other');
    return Response.json({ updated: now, clips }, { headers: { 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=600' } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
};

export const config = { path: '/api/clips' };
