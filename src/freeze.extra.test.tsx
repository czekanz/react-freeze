import React, { Dispatch, useEffect, useState } from "react";
import {
  create,
  act,
  ReactTestRenderer,
  ReactTestRendererJSON,
} from "react-test-renderer";

import { Freeze } from ".";

test("Renders the placeholder while frozen", () => {
  function Content() {
    return <div>content</div>;
  }
  function Placeholder() {
    return <span>loading</span>;
  }
  function A() {
    return (
      <Freeze freeze placeholder={<Placeholder />}>
        <Content />
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findAllByType(Content)).toHaveLength(0);
  expect(testInstance.findByType(Placeholder)).toBeTruthy();
});

test("Does not render the placeholder while not frozen", () => {
  function Content() {
    return <div>content</div>;
  }
  function Placeholder() {
    return <span>loading</span>;
  }
  function A() {
    return (
      <Freeze freeze={false} placeholder={<Placeholder />}>
        <Content />
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findByType(Content)).toBeTruthy();
  expect(testInstance.findAllByType(Placeholder)).toHaveLength(0);
});

test("Placeholder defaults to null when frozen", () => {
  function Content() {
    return <div />;
  }
  function A() {
    return (
      <Freeze freeze>
        <Content />
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  expect(testRenderer.toJSON()).toBe(null);
});

test("Swaps children for placeholder when toggled to frozen", () => {
  function Content() {
    return <div>content</div>;
  }
  function Placeholder() {
    return <span>loading</span>;
  }
  function A({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze} placeholder={<Placeholder />}>
        <Content />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<A freeze={false} />);
  });
  expect((testRenderer?.toJSON() as ReactTestRendererJSON).children).toEqual([
    "content",
  ]);
  act(() => testRenderer?.update(<A freeze />));
  expect((testRenderer?.toJSON() as ReactTestRendererJSON).children).toEqual([
    "loading",
  ]);
  act(() => testRenderer?.update(<A freeze={false} />));
  expect((testRenderer?.toJSON() as ReactTestRendererJSON).children).toEqual([
    "content",
  ]);
});

test("Renders multiple children when not frozen", () => {
  function First() {
    return <div>first</div>;
  }
  function Second() {
    return <div>second</div>;
  }
  function A() {
    return (
      <Freeze freeze={false}>
        <First />
        <Second />
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findByType(First)).toBeTruthy();
  expect(testInstance.findByType(Second)).toBeTruthy();
});

test("Hides all children when frozen", () => {
  function First() {
    return <div>first</div>;
  }
  function Second() {
    return <div>second</div>;
  }
  function A() {
    return (
      <Freeze freeze>
        <First />
        <Second />
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findAllByType(First)).toHaveLength(0);
  expect(testInstance.findAllByType(Second)).toHaveLength(0);
});

test("Renders string children when not frozen", () => {
  function A() {
    return <Freeze freeze={false}>hello world</Freeze>;
  }
  const testRenderer = create(<A />);
  expect(testRenderer.toJSON()).toBe("hello world");
});

test("Nested Freeze components both hide their children", () => {
  function Inner() {
    return <div>inner</div>;
  }
  function Outer() {
    return <div>outer</div>;
  }
  function A() {
    return (
      <Freeze freeze>
        <Outer />
        <Freeze freeze>
          <Inner />
        </Freeze>
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findAllByType(Outer)).toHaveLength(0);
  expect(testInstance.findAllByType(Inner)).toHaveLength(0);
});

test("Outer frozen hides children of a non-frozen inner Freeze", () => {
  function Inner() {
    return <div>inner</div>;
  }
  function A() {
    return (
      <Freeze freeze>
        <Freeze freeze={false}>
          <Inner />
        </Freeze>
      </Freeze>
    );
  }
  const testRenderer = create(<A />);
  expect(testRenderer.root.findAllByType(Inner)).toHaveLength(0);
});

test("Sibling Freeze instances freeze independently", () => {
  function Left() {
    return <div>left</div>;
  }
  function Right() {
    return <div>right</div>;
  }
  function A() {
    return (
      <>
        <Freeze freeze={false}>
          <Left />
        </Freeze>
        <Freeze freeze>
          <Right />
        </Freeze>
      </>
    );
  }
  const testRenderer = create(<A />);
  const testInstance = testRenderer.root;
  expect(testInstance.findByType(Left)).toBeTruthy();
  expect(testInstance.findAllByType(Right)).toHaveLength(0);
});

test("Mount effect runs once and is not torn down by freezing", () => {
  let mounts = 0;
  let cleanups = 0;
  function Child() {
    useEffect(() => {
      mounts = mounts + 1;
      return () => {
        cleanups = cleanups + 1;
      };
    }, []);
    return <div />;
  }
  function A({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze}>
        <Child />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<A freeze={false} />);
  });
  expect(mounts).toBe(1);
  expect(cleanups).toBe(0);
  act(() => testRenderer?.update(<A freeze />));
  act(() => testRenderer?.update(<A freeze={false} />));
  expect(mounts).toBe(1);
  expect(cleanups).toBe(0);
});

test("Repeated freeze/defrost cycles keep state intact", () => {
  let subscription: Dispatch<number>;
  // @ts-ignore unused prop
  function Inner({ value }: { value: number }) {
    return <div />;
  }
  function Subscriber() {
    const [value, setValue] = useState(0);
    useEffect(() => {
      subscription = setValue;
    }, []);
    return <Inner value={value} />;
  }
  function Container({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze}>
        <Subscriber />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<Container freeze={false} />);
  });
  const testInstance = testRenderer?.root;
  act(() => subscription(5));
  expect(testInstance?.findByType(Inner).props.value).toEqual(5);
  act(() => testRenderer?.update(<Container freeze />));
  act(() => testRenderer?.update(<Container freeze={false} />));
  expect(testInstance?.findByType(Inner).props.value).toEqual(5);
  act(() => subscription(9));
  act(() => testRenderer?.update(<Container freeze />));
  act(() => testRenderer?.update(<Container freeze={false} />));
  expect(testInstance?.findByType(Inner).props.value).toEqual(9);
});

test("Latest update before defrost is shown after defrost", () => {
  let subscription: Dispatch<number>;
  // @ts-ignore unused prop
  function Inner({ value }: { value: number }) {
    return <div />;
  }
  function Subscriber() {
    const [value, setValue] = useState(0);
    useEffect(() => {
      subscription = setValue;
    }, []);
    return <Inner value={value} />;
  }
  function Container({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze}>
        <Subscriber />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<Container freeze={false} />);
  });
  const testInstance = testRenderer?.root;
  act(() => testRenderer?.update(<Container freeze />));
  act(() => subscription(42));
  expect(testInstance?.findByType(Inner).props.value).toEqual(0);
  act(() => testRenderer?.update(<Container freeze={false} />));
  expect(testInstance?.findByType(Inner).props.value).toEqual(42);
});

test("Unmounting a frozen Freeze does not throw", () => {
  function Content() {
    return <div />;
  }
  function A({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze}>
        <Content />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<A freeze />);
  });
  expect(() => act(() => testRenderer?.unmount())).not.toThrow();
});

test("Renders frozen content into the tree after defrost", () => {
  function Content() {
    return <div>content</div>;
  }
  function A({ freeze }: { freeze: boolean }) {
    return (
      <Freeze freeze={freeze}>
        <Content />
      </Freeze>
    );
  }
  let testRenderer: ReactTestRenderer | undefined;
  act(() => {
    testRenderer = create(<A freeze />);
  });
  expect(testRenderer?.toJSON()).toBe(null);
  act(() => testRenderer?.update(<A freeze={false} />));
  expect((testRenderer?.toJSON() as ReactTestRendererJSON).type).toBe("div");
});
