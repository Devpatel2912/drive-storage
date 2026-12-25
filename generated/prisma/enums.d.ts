export declare const FileType: {
    readonly FOLDER: 'FOLDER';
    readonly FILE: 'FILE';
};
export type FileType = (typeof FileType)[keyof typeof FileType];
