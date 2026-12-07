SELECT JSON_OBJECT(
    'leftId', low_profile_id,
    'rightId', high_profile_id,
    'leftProfileVersion', low_profile_version,
    'rightProfileVersion', high_profile_version,
    'featureVersion', feature_version,
    'features', features,
    'previewScore', preview_score,
    'leftSuitable', low_suitable,
    'rightSuitable', high_suitable,
    'label', CASE WHEN low_suitable = 0 OR high_suitable = 0 THEN 0 ELSE 1 END
)
FROM roommate_pair_feedback
WHERE feature_version = 'roommate-pair-v2'
  AND (low_suitable = 0 OR high_suitable = 0 OR (low_suitable = 1 AND high_suitable = 1))
ORDER BY low_profile_id, high_profile_id, low_profile_version, high_profile_version, feature_hash;
