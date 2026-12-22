export function buildContentPlan(state) {
  const files = {};
  const cf = state.contentFiles || {};
  const st = state.content.source_type;
  const startFile = state.content.start_file || 'index.html';
  const contentConfig = { source_type: 'project_folder', url: '', start_file: startFile };

  if (st === 'web_url' || st === 'url') {
    contentConfig.source_type = 'web_url';
    contentConfig.url = state.content.url || '';
    return { files, contentConfig };
  }

  if (st === 'pdf_document') {
    Object.assign(files, cf);
    contentConfig.source_type = 'project_folder';
    contentConfig.start_file = 'index.html';
    return { files, contentConfig };
  }

  Object.assign(files, cf);
  contentConfig.source_type = 'project_folder';
  if (!files[contentConfig.start_file]) {
    if (files['index.html']) contentConfig.start_file = 'index.html';
    else contentConfig.start_file = Object.keys(files)[0] || 'index.html';
  }
  return { files, contentConfig };
}
