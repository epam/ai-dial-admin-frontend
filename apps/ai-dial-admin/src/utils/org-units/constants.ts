import { CREATE_FOLDER_FORBIDDEN_CHARS } from '@/src/components/Common/FileManager/constants';

/**
 * A new unit name must be usable both by Core (`OrgUnitService.requireName`) and by chat, whose file endpoints
 * and own name rule refuse more than Core does (`IsValidFilePath`, `isValidDialEntityName` in ai-dial-chat). The
 * union of the two is checked here, because a unit that chat cannot publish into is a unit nobody can use.
 */

/** Global copy of the folder set (`: ; , = / { } % & \ "`), so every offending character can be listed. */
export const UNIT_NAME_FORBIDDEN_CHARS = new RegExp(CREATE_FOLDER_FORBIDDEN_CHARS.source, 'g');

/** Control characters (tab and null included) and the bidirectional overrides that can spoof a name. */
export const UNIT_NAME_INVISIBLE_CHARS = /[\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;

/** Names Core reserves inside a unit, compared lower-cased. */
export const UNIT_RESERVED_NAMES: ReadonlySet<string> = new Set(['roles', 'role-assignments', 'rate']);

export const UNIT_NAME_MAX_BYTES = 255;
