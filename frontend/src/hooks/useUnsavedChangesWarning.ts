import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * 未保存の変更がある場合に、ページ遷移をブロックして警告を表示するカスタムフック。
 * react-router-domの遷移と、ブラウザのリロード/タブを閉じる操作の両方に対応します。
 * @param isDirty - フォーム等に変更があるかどうかを示す真偽値
 */
const useUnsavedChangesWarning = (isDirty: boolean) => {
    const blocker = useBlocker(isDirty);

    // react-router-domによるアプリ内遷移のブロッキングを処理
    useEffect(() => {
        if (blocker.state === 'blocked') {
            // ブラウザの確認ダイアログを表示
            if (window.confirm('内容が保存されていません。')) {
                blocker.proceed();
            } else {
                blocker.reset();
            }
        }
    }, [blocker]);

    // ブラウザのリロード、タブを閉じるなどの操作をブロッキング
    useEffect(() => {
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            if (isDirty) {
                event.preventDefault();
                // 標準仕様では、ここで返す文字列はほとんどのモダンブラウザで表示されない
                // 代わりにブラウザ固定の確認メッセージが表示される
                event.returnValue = '内容は保存されていません。';
            }
        };

        window.addEventListener('beforeunload', onBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
        };
    }, [isDirty]);
};

export default useUnsavedChangesWarning;
