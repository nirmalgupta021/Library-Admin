import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BookBorrowersComponent } from './book-borrowers.component';

describe('BookBorrowersComponent', () => {
  let component: BookBorrowersComponent;
  let fixture: ComponentFixture<BookBorrowersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookBorrowersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BookBorrowersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
