-- Versioned definition of the scientific instruments, exactly as implemented in OPPORTUNITY 1.x.
-- Item texts are the translation keys of src/i18n/locales/original/*.json (repository, versioned).
insert into public.questionnaire_versions (id, instrument, version, item_count, min_code, max_code, definition) values
('CATCH@1.0.0', 'CATCH', '1.0.0', 19, 0, 4, $${
  "source": "InefFront questionnaire.component.ts / result-details.component.ts / details.component.ts",
  "item_key_pattern": "{YOUNG_?}CATCH_{n}{_games?}",
  "variants": {"young": "age <= 17 (floor(days/365.25))", "games": "study_type = traditional"},
  "response_scale": {"stored": [0,1,2,3,4], "presented": [1,2,3,4,5],
                     "labels": ["strongly_disagree","disagree","cant_decide","agree","strongly_agree"]},
  "dimensions": {"D1_F1_C_POINAT": [7,9,12,14], "D2_F2_C_NEINAT": [2,6,10,15,17],
                 "D3_F3_C_SOCO": [1,3,11,13,16,18], "D4_F4_C_BEHE": [4,5,8,19]},
  "reversed_items": [],
  "chart_aggregation": "mean of (code+1) per dimension", "export_aggregation": "sum of (code+1) per dimension"
}$$::jsonb),
('NATGEN@1.0.0', 'NATGEN', '1.0.0', 15, 0, 4, $${
  "source": "InefFront questionnaire.component.ts / result-details.component.ts / details.component.ts",
  "item_key_pattern": "{YOUNG_?}NATGEN_{n}{_games?}",
  "variants": {"young": "age <= 17 (floor(days/365.25))", "games": "study_type = traditional"},
  "response_scale": {"stored": [0,1,2,3,4], "presented": [1,2,3,4,5],
                     "labels": ["strongly_disagree","disagree","cant_decide","agree","strongly_agree"]},
  "dimensions": {"D1_F1_N_SEBE": [5,7,9,11,13], "D2_F2_N_SEEM": [1,3,6,8,14], "D3_F3_N_EGAT": [2,4,10,12,15]},
  "reversed_items": {"charts": {"items": [2], "rule": "5-(code+1)"},
                     "exports": {"items": [12,13,15], "rule": "6-(code+1)"},
                     "status": "DISCREPANCY D-01 pending scientific validation"},
  "chart_aggregation": "mean", "export_aggregation": "sum"
}$$::jsonb),
('GES@1.0.0', 'GES', '1.0.0', 5, 1, 7, $${
  "source": "InefFront questionnaire.component.ts / result-details.component.ts / details.component.ts",
  "items": ["GES_JOY","GES_REJECTION","GES_SADNESS","GES_ANGER","GES_FEAR"],
  "response_scale": {"stored": [1,2,3,4,5,6,7], "presented": [1,2,3,4,5,6,7]},
  "observations": "free text, optional (ges_observations)",
  "dimensions": {"D1_POEM": "JOY", "D2_NEEM": "mean(REJECTION, SADNESS, ANGER, FEAR)"},
  "images": {"JOY": ["joy_neutral_w","joy_neutral_m","joy_w","joy_m"],
             "REJECTION": ["disgust_neutral_m","disgust_neutral_w","disgust_m","disgust_w"],
             "SADNESS": ["sadness_neutral_w","sadness_neutral_m","sadness_w","sadness_m"],
             "ANGER": ["anger_neutral_m","anger_neutral_w","anger_m","anger_w"],
             "FEAR": ["fear_neutral_w","fear_neutral_m","fear_w","fear_m"]}
}$$::jsonb);
