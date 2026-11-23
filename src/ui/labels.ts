import type { CareerStatus, LifeEventType } from '../types';

export const EVENT_TYPE_LABELS: Record<LifeEventType, string> = {
  job_start: '入职',
  promotion: '升职',
  job_change: '跳槽',
  pay_cut: '降薪',
  pay_raise: '加薪',
  unemployment: '失业',
  reemployment: '再就业',
  postgrad_prep: '考研备考',
  postgrad_success: '考研成功',
  postgrad_failure: '考研失败',
  civil_prep: '考公备考',
  civil_success: '考公成功',
  civil_failure: '考公失败',
  relocation: '搬家',
  rent_change: '租金变化',
  major_purchase: '大额消费',
  medical_expense: '医疗/突发支出',
  city_migration: '城市迁移',
};

export const EVENT_TYPE_GROUPS: Array<{ label: string; types: LifeEventType[] }> = [
  { label: '职业发展', types: ['job_start', 'promotion', 'job_change', 'pay_cut', 'pay_raise', 'unemployment', 'reemployment'] },
  { label: '学习与考试', types: ['postgrad_prep', 'postgrad_success', 'postgrad_failure', 'civil_prep', 'civil_success', 'civil_failure'] },
  { label: '生活与财务', types: ['relocation', 'rent_change', 'major_purchase', 'medical_expense', 'city_migration'] },
];

export const CAREER_STATUS_LABELS: Record<CareerStatus, string> = {
  employed: '在职',
  unemployed: '失业',
  job_gap: '求职空窗',
  exam_prep: '备考中',
  student: '读研中',
};