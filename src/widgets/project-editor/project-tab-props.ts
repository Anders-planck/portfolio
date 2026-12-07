import type {
  ProjectContent,
  ProjectFields,
} from '../../entities/project/project-draft'

/**
 * What every tab of the project editor gets: the values being typed and how
 * to change them. A change shows at once and is handed up to be saved.
 */
export interface ProjectTabProps {
  fields: ProjectFields
  content: ProjectContent
  onFieldsChange: (edit: Partial<ProjectFields>) => void
  onContentChange: (edit: Partial<ProjectContent>) => void
}
