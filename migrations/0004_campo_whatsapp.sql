-- Los campos que ya pedían un WhatsApp como texto pasan al tipo "whatsapp", con selector de país.
UPDATE versiones SET campos = (
  SELECT json_group_array(json(CASE
    WHEN value ->> '$.tipo' = 'texto' AND value ->> '$.nombre' LIKE '%whatsapp%'
      AND value ->> '$.ejemplo' NOT GLOB '*[^0-9]*' AND length(value ->> '$.ejemplo') BETWEEN 8 AND 15
    THEN json_set(value, '$.tipo', 'whatsapp', '$.limite', NULL, '$.etiqueta', replace(value ->> '$.etiqueta', ', con código de país', ''))
    ELSE value END))
  FROM json_each(versiones.campos)
) WHERE campos LIKE '%whatsapp%';
