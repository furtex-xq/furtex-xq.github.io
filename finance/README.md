# Financial Intelligence — курс финансового мышления

Открыть: https://furtex-xq.github.io/finance/

10 модулей, 35 лекций с тестами, практикой и заметками; калькуляторы (сложный процент, runway, LTV/CAC, плечо, SaaS, правило 72); план на 3 года; конспекты 8 книг; словарь.

Прогресс, заметки и отметки хранятся в localStorage браузера.

## Как добавить лекцию
Открой нужный файл в `content/` и добавь объект в массив `lessons`:
`{ id, title, minutes, body (HTML), takeaways[], practice (HTML), quiz: [{ q, options[], a, explain }] }`.
Новый модуль — новый файл `content/*.js` + `<script>` в `index.html`.
