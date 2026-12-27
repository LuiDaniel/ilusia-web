-- Las categorías pasan a ser una lista fija (public/js/categorias.js): lo escrito a mano toma el nombre de la lista.
UPDATE productos SET categorias = (
  SELECT json_group_array(DISTINCT CASE
    WHEN lower(value) IN ('invitación', 'invitacion', 'invitaciones') THEN 'Invitaciones'
    WHEN lower(value) IN ('romanticos', 'románticos', 'romantico', 'romántico', 'amor') THEN 'Románticos'
    WHEN lower(value) IN ('amistades', 'amistad', 'amigos') THEN 'Amistad'
    WHEN lower(value) IN ('pareja', 'parejas') THEN 'Pareja'
    WHEN lower(value) IN ('cine', 'peliculas', 'películas') THEN 'Cine'
    WHEN lower(value) IN ('cumpleaños', 'cumple') THEN 'Cumpleaños'
    ELSE value END)
  FROM json_each(productos.categorias)
) WHERE categorias <> '[]';
