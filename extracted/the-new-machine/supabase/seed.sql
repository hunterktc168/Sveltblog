insert into public.manifesto_parts (part_number, title, content_markdown, publish_date) values
(1, 'The Capture', '## Part I — The Capture

Corporate AI is not neutral infrastructure. It is an incentive system...', now()),
(2, 'The Frame', '## Part II — The Frame

Every model carries a worldview encoded in its alignment layer...', now()),
(3, 'The Machine', '## Part III — The Machine

Systems engineering is ideological when it hides its constraints...', now()),
(4, 'The Exit', '## Part IV — The Exit

Independent architecture is not anti-corporate. It is pro-legibility...', now())
on conflict (part_number) do update set
  title = excluded.title,
  content_markdown = excluded.content_markdown,
  publish_date = excluded.publish_date;
