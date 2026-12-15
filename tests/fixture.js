'use strict';

function validData() {
  return {
    meta: { schemaVersion: 2, generatedAt: '2026-07-15T00:00:00+08:00', sourceFile: '/private/source.txt', uniqueEntries: 3 },
    profile: {
      headline: '你习惯把模糊需求翻译成可执行系统',
      narrative: '工程语言与协作语言同时高频。',
      disclaimer: '探索性工作语言分析，不是心理、人格或能力测评。',
      role: { label: '互联网 · 技术负责人', evidenceLevel: 'strong', status: 'confirmed' },
    },
    insights: [{
      id: 'anchor', type: 'pattern', title: '系统化翻译者', claim: '把需求转成工程路径。',
      status: 'inferred', evidenceLevel: 'strong', supportingEvidence: ['需求(20)', '代码(10)'],
      counterEvidence: ['客户信号较少'], alternativeExplanation: '也可能来自当前项目阶段。',
      limitations: ['词库没有时间信息。'], reflectionQuestion: '这像你吗？', public: true,
    }],
    signals: {
      industries: [{ name: '互联网', strength: 100, evidenceLevel: 'strong', evidence: ['需求(20)'] }],
      functions: [
        { name: '技术/研发', strength: 90, evidenceLevel: 'strong', evidence: ['代码(10)'] },
        { name: '产品', strength: 62, evidenceLevel: 'medium', evidence: [] },
        { name: '管理/领导', strength: 48, evidenceLevel: 'medium', evidence: [] },
        { name: 'AI/算法', strength: 35, evidenceLevel: 'weak', evidence: [] },
        { name: '数据', strength: 28, evidenceLevel: 'weak', evidence: [] },
        { name: '运营', strength: 18, evidenceLevel: 'weak', evidence: [] },
      ],
    },
    languageMap: { groups: [{ name: '工程语言', items: ['代码(10)'] }] },
    people: { interpretation: '仅表示可能的人物称呼。', candidates: [{ word: '测试哥', freq: 30 }] },
    opportunities: [{
      topic: '客户语言', description: '客户主题可见较少。', visibilityLevel: 'low', evidenceLevel: 'weak',
      observedTerms: [], unseenTerms: ['NPS'], limitation: '未出现不等于不了解。',
      reflectionQuestion: '最近是否远离客户现场？', action: '旁听一次客户访谈。',
    }],
    actions: [{ title: '靠近客户现场', detail: '旁听一次访谈并记录客户原话。' }],
    privacy: {
      publicHeadline: '我的工作语言更像一名系统化翻译者', publicInsightIds: ['anchor'],
      publicWords: ['需求(20)', '代码(10)', '测试哥(30)'], sensitiveWords: ['测试哥'],
      methodologyNote: '探索性工作语言分析，不是心理或能力测评。',
    },
    methodology: { quality: { rawRows: 3, uniqueEntries: 3, duplicateRows: 0, saturatedFrequencyEntries: 0 }, limitations: ['词库没有时间信息。'] },
  };
}

module.exports = { validData };
