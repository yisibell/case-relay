---
layout: home
title: CaseRelay
titleTemplate: false
description: 用 Markdown 管理测试用例，用 AI 验收需求，用 Playwright 执行稳定回归。
hero:
  name: CaseRelay
  text: AI 驱动的 Web 自动化测试
  tagline: 用 Markdown 管理用例，用 AI 验收需求，<br>用 Playwright 持续验证核心功能。
  image:
    src: /caserelay.svg
    alt: CaseRelay
  actions:
    - theme: brand
      text: 什么是 CaseRelay？
      link: /guide/project-overview
    - theme: alt
      text: 快速上手
      link: /guide/quick-start
    - theme: alt
      text: GitHub
      link: https://github.com/yisibell/case-relay
features:
  - title: 用例管理
    icon: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="18" rx="3"/><rect x="8" y="2" width="8" height="4" rx="1.5" fill="var(--vp-c-bg-soft)"/><path d="m8 13 3 3 5-6"/></svg>'
    details: 按测试阶段、平台、分类和标签筛选用例，追溯关联的 Jira 需求。
    link: /cases/
    linkText: 全部用例
  - title: AI 验收
    icon: '<svg viewBox="0 0 24 24"><path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v6m-3-3h6m-2 11v4m-2-2h4"/></svg>'
    details: 从 PRD 生成用例，由 AI Agent 分批操作浏览器，逐步核对结果。
    link: /guide/skills
    linkText: 使用 Skill
  - title: 稳定回归
    icon: '<svg viewBox="0 0 24 24"><path d="M21 10a9 9 0 0 0-16-4L3 8m0-5v5h5M3 14a9 9 0 0 0 16 4l2-2m0 5v-5h-5"/><path d="m10 9 5 3-5 3z"/></svg>'
    details: 在指定环境一键运行 Playwright 脚本，自动归档本轮测试报告。
    link: /guide/quick-start#稳定回归
    linkText: 运行回归
  - title: 报告追溯
    icon: '<svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 17v-3m4 3v-6m4 6v-4"/></svg>'
    details: 从批次汇总定位单条用例，查看执行步骤、截图和失败断言。
    link: /reports/
    linkText: 查看报告
---
