// api/proxy.js

// Список доменов, которые разрешено проксировать.
// Это защищает ваш прокси от использования посторонними.
const ALLOWED_TARGETS = [
  'https://radar-map.ru/',
  'https://radar-vrv.ru/'
];

// Разрешённый источник (ваш сайт).
// Можно указать '*' для доступа с любого домена, но это менее безопасно.
const ALLOWED_ORIGIN = 'https://www.tav.perm.ru';

export default async function handler(request, response) {
  // 1. Устанавливаем CORS-заголовки для ответа.
  //    Vercel Functions не добавляют их автоматически[reference:1].
  response.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  response.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 2. Обрабатываем preflight-запрос браузера (OPTIONS).
  //    Без успешного ответа на него браузер не выполнит основной запрос[reference:2].
  if (request.method === 'OPTIONS') {
    return response.status(204).end();
  }

  // 3. Извлекаем целевой URL из query-параметра.
  const targetUrl = request.query.url;

  // 4. Проверяем, что URL передан и находится в белом списке.
  if (!targetUrl || !ALLOWED_TARGETS.some(prefix => targetUrl.startsWith(prefix))) {
    return response.status(403).json({ error: 'Forbidden' });
  }

  // 5. Выполняем запрос к целевому источнику.
  try {
    // Встроенный fetch доступен в Node.js 18+ на Vercel[reference:3].
    const upstreamResponse = await fetch(targetUrl, {
      headers: {
        // Некоторые сайты могут блокировать запросы без User-Agent.
        'User-Agent': 'Mozilla/5.0 (compatible; tav-perm-proxy/1.0)'
      }
    });

    // 6. Получаем данные и возвращаем их клиенту.
    const data = await upstreamResponse.text();
    response.setHeader('Content-Type', 'application/json');
    return response.status(200).send(data);

  } catch (error) {
    // 7. Обрабатываем ошибки (таймауты, недоступность источника и т.д.).
    console.error('Proxy fetch error:', error);
    return response.status(502).json({ error: 'Bad Gateway' });
  }
}
